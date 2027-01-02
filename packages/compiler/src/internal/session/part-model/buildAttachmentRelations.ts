import {
  AutoMovieGeometryRigidTransform,
  type IAutoMovieGeometryPartCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieFrameReference,
  IAutoMoviePartAttachment,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
  IAutoMovieStagingRelation,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";
import type { IBuiltAttachments } from "./IBuiltAttachments";

/**
 * Validate declared timed port-to-port attachments and lower each into a rigid
 * `IAutoMovieStagingRelation` over its half-open `[from, to)` interval.
 *
 * While active, `support` rigidly carries `base` (`lead: 1`, `meet: "frames"`, all 6 DOFs
 * held at 0). At release (`to`), the relation ends so a free body continues with its exact
 * instantaneous world pose, linear velocity (`v + omega x r`) and angular velocity.
 */
export function buildAttachmentRelations(
  attachments: readonly IAutoMoviePartAttachment[],
  compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>,
  errors: IAutoMovieCompilerFinding[],
  internalId: (stem: string) => string,
  bodies?: readonly IAutoMovieStagingBody[],
): IBuiltAttachments {
  const relations: IAutoMovieStagingRelation[] = [];
  const metadataById: Map<
    string,
    { readonly support: string; readonly base: string }
  > = new Map();
  const firstByPair = new Map<string, number>();
  const pairs: { id: string; pair: string; base: string }[] = [];
  let bodyById: Map<string, IAutoMovieStagingBody> | undefined;

  for (let i: number = 0; i < attachments.length; ++i) {
    const attachment: IAutoMoviePartAttachment = attachments[i]!;
    const sources = attachment.location ? [attachment.location] : [];
    const baseSegments: readonly (string | number)[] = ["attachments", i];

    if (attachment.support.body === attachment.base.body) {
      errors.push(
        finding(
          "conflict",
          baseSegments,
          sources,
          attachment.support.body,
          "Two distinct staged bodies",
          `Attachment ${i} cannot attach body "${attachment.support.body}" to itself.`,
          "Specify distinct support and base body identifiers.",
        ),
      );
      continue;
    }

    const supportCompiled = compiledByBody.get(attachment.support.body);
    const mountSite: string | undefined = attachment.support.site;
    // Part ports and sites are already indexed. Only a site on a separate
    // rig needs the staged declaration, shared across all its mounts.
    let supportBody: IAutoMovieStagingBody | undefined;
    if (supportCompiled === undefined && mountSite !== undefined && bodies) {
      if (!bodyById) {
        bodyById = new Map();
        for (const body of bodies) bodyById.set(body.id, body);
      }
      supportBody = bodyById.get(attachment.support.body);
    }
    if (supportCompiled === undefined && supportBody === undefined) {
      errors.push(
        finding(
          "reference",
          [...baseSegments, "support", "body"],
          sources,
          attachment.support.body,
          "A staged part-model body",
          `Unknown attachment support body "${attachment.support.body}".`,
          "Reference a body declared in the scene.",
        ),
      );
      continue;
    }
    const baseCompiled = compiledByBody.get(attachment.base.body);
    if (baseCompiled === undefined) {
      errors.push(
        finding(
          "reference",
          [...baseSegments, "base", "body"],
          sources,
          attachment.base.body,
          "A staged part-model body",
          `Unknown attachment base body "${attachment.base.body}".`,
          "Reference a body declared in the scene.",
        ),
      );
      continue;
    }

    const mountGap: number = attachment.mount?.gap ?? 0;
    if (!Number.isFinite(mountGap) || mountGap < 0) {
      errors.push(
        finding(
          "range",
          [...baseSegments, "mount", "gap"],
          sources,
          mountGap,
          "A finite nonnegative clearance gap in metres",
          `Mount gap ${mountGap} m must be finite and nonnegative.`,
          "Specify a nonnegative gap in metres.",
        ),
      );
      continue;
    }

    let supportRef: IAutoMovieFrameReference;
    if (mountSite !== undefined) {
      const resolvedSite = resolveSupportSiteFrame(
        attachment.support.body,
        mountSite,
        supportCompiled,
        supportBody,
        mountGap,
      );
      if (resolvedSite === undefined) {
        errors.push(
          finding(
            "reference",
            [...baseSegments, "support", "site"],
            sources,
            mountSite,
            "A carrying site or joint declared on the support body",
            `Support body "${attachment.support.body}" has no carrying site "${mountSite}".`,
            "Declare the carrying site on the support body or name an existing site.",
          ),
        );
        continue;
      }
      supportRef = resolvedSite;
    } else {
      const supportPort = Object.hasOwn(
        supportCompiled!.ports,
        attachment.support.port,
      )
        ? supportCompiled!.ports[attachment.support.port]
        : undefined;
      if (supportPort === undefined) {
        errors.push(
          finding(
            "reference",
            [...baseSegments, "support", "port"],
            sources,
            attachment.support.port,
            "A public port on the support body",
            `Support body "${attachment.support.body}" has no public port "${attachment.support.port}".`,
            "Select an exported support port on the support body.",
          ),
        );
        continue;
      }
      if (supportPort.accepts !== "support" && supportPort.accepts !== "both") {
        errors.push(
          finding(
            "conflict",
            [...baseSegments, "support", "port"],
            sources,
            supportPort.accepts,
            "A port accepting outgoing support connections ('support' or 'both')",
            `Port "${attachment.support.port}" on "${attachment.support.body}" only accepts "${supportPort.accepts}".`,
            "Use a port with accepts 'support' or 'both' on the supporting body.",
          ),
        );
        continue;
      }
      supportRef = portFrameReference(
        attachment.support.body,
        supportCompiled!,
        supportPort,
        mountGap,
      );
    }

    const basePort = Object.hasOwn(baseCompiled.ports, attachment.base.port)
      ? baseCompiled.ports[attachment.base.port]
      : undefined;
    if (basePort === undefined) {
      errors.push(
        finding(
          "reference",
          [...baseSegments, "base", "port"],
          sources,
          attachment.base.port,
          "A public port on the carried base body",
          `Carried body "${attachment.base.body}" has no public port "${attachment.base.port}".`,
          "Select an exported base port on the carried body.",
        ),
      );
      continue;
    }
    if (basePort.accepts !== "base" && basePort.accepts !== "both") {
      errors.push(
        finding(
          "conflict",
          [...baseSegments, "base", "port"],
          sources,
          basePort.accepts,
          "A port accepting incoming base connections ('base' or 'both')",
          `Port "${attachment.base.port}" on "${attachment.base.body}" only accepts "${basePort.accepts}".`,
          "Use a port with accepts 'base' or 'both' on the carried body.",
        ),
      );
      continue;
    }

    // Name the attachment by what it joins and when, never by its place in the
    // list: inserting or reordering another pair must not rename this one.
    // A slash separates a group from its statement, so a name carries it as the
    // JSON escape, which still tells one value from every other.
    const pair = [
      attachment.support.body,
      attachment.support.site ?? null,
      attachment.support.port,
      attachment.base.body,
      attachment.base.port,
    ];
    const identity: string = JSON.stringify([...pair, attachment.during]).replaceAll("/", "\\u002f");
    const relationId: string = internalId(`__part_attachment_${identity}`);
    metadataById.set(relationId, {
      support: attachment.support.body,
      base: attachment.base.body,
    });
    // The solved order belongs to the phase cutter. A repeated pair carries
    // provenance beside the staging, without changing any authored edge.
    const key = JSON.stringify(pair);
    const first = firstByPair.get(key);
    if (first === undefined) firstByPair.set(key, relations.length);
    else {
      const base = attachment.base.body;
      if (first >= 0) {
        pairs.push({ id: relations[first]!.id, pair: key, base });
        firstByPair.set(key, -1);
      }
      pairs.push({ id: relationId, pair: key, base });
    }
    relations.push({
      type: "relation",
      id: relationId,
      ...(attachment.location ? { location: attachment.location } : {}),
      during: attachment.during,
      a: supportRef,
      b: portFrameReference(attachment.base.body, baseCompiled, basePort, 0),
      meet: "frames",
      lead: 1,
    });
  }

  return { relations, metadataById, ...(pairs.length > 0 && { attachmentPairs: pairs }) };
}

const IDENTITY_ROTATION = { x: 0, y: 0, z: 0, w: 1 } as const;

function withGap(frame: IAutoMovieRigidTransform, gap: number): IAutoMovieRigidTransform {
  if (gap === 0) return frame;
  return AutoMovieGeometryRigidTransform.prepareCompose(frame)({
    position: { x: 0, y: gap, z: 0 },
    rotation: IDENTITY_ROTATION,
  });
}

function resolveSupportSiteFrame(
  body: string,
  siteName: string,
  compiled: IAutoMovieGeometryPartCompiled | undefined,
  stagedBody: IAutoMovieStagingBody | undefined,
  gap: number,
): IAutoMovieFrameReference | undefined {
  if (compiled !== undefined) {
    if (Object.hasOwn(compiled.sites, siteName)) {
      const site = compiled.sites[siteName]!;
      const linkFrame: IAutoMovieFrameReference =
        site.link === compiled.rootLink
          ? { type: "body", body }
          : { type: "body", body, frame: site.link };
      const placed = withGap(
        { position: site.frame.translation, rotation: site.frame.rotation },
        gap,
      );
      return { type: "offset", from: linkFrame, by: placed };
    }
    if (Object.hasOwn(compiled.ports, siteName)) {
      return portFrameReference(body, compiled, compiled.ports[siteName]!, gap);
    }
    return undefined;
  }
  if (stagedBody !== undefined && stagedBody.rig.type === "rig") {
    const rig = stagedBody.rig;
    const site = rig.sites?.find((s) => s.id === siteName);
    if (site !== undefined) {
      const from: IAutoMovieFrameReference = { type: "body", body, frame: site.id };
      return gap === 0
        ? from
        : {
            type: "offset",
            from,
            by: { position: { x: 0, y: gap, z: 0 }, rotation: IDENTITY_ROTATION },
          };
    }
    const link = rig.links.find((l) => l.id === siteName);
    if (link !== undefined) {
      const from: IAutoMovieFrameReference = { type: "body", body, frame: link.id };
      return gap === 0
        ? from
        : {
            type: "offset",
            from,
            by: { position: { x: 0, y: gap, z: 0 }, rotation: IDENTITY_ROTATION },
          };
    }
  }
  return undefined;
}

function portFrameReference(
  body: string,
  compiled: IAutoMovieGeometryPartCompiled,
  port: IAutoMovieGeometryPartCompiled.IPort,
  gap: number,
): IAutoMovieFrameReference {
  const linkFrame: IAutoMovieFrameReference =
    port.link === compiled.rootLink
      ? { type: "body", body }
      : { type: "body", body, frame: port.link };
  return {
    type: "offset",
    from: linkFrame,
    by: withGap(
      {
        position: port.frame.translation,
        rotation: port.frame.rotation,
      },
      gap,
    ),
  };
}
