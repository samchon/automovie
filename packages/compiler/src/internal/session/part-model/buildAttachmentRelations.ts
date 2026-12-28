import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieFrameReference,
  IAutoMoviePartAttachment,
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
): IBuiltAttachments {
  const relations: IAutoMovieStagingRelation[] = [];
  const metadataById: Map<
    string,
    { readonly support: string; readonly base: string }
  > = new Map();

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
    if (supportCompiled === undefined) {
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

    const supportPort = Object.hasOwn(
      supportCompiled.ports,
      attachment.support.port,
    )
      ? supportCompiled.ports[attachment.support.port]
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

    const relationId: string = internalId(`__part_attachment_${i}`);
    metadataById.set(relationId, {
      support: attachment.support.body,
      base: attachment.base.body,
    });
    relations.push({
      type: "relation",
      id: relationId,
      ...(attachment.location ? { location: attachment.location } : {}),
      during: attachment.during,
      a: portFrameReference(
        attachment.support.body,
        supportCompiled,
        supportPort,
      ),
      b: portFrameReference(attachment.base.body, baseCompiled, basePort),
      meet: "frames",
      lead: 1,
    });
  }

  return { relations, metadataById };
}

function portFrameReference(
  body: string,
  compiled: IAutoMovieGeometryPartCompiled,
  port: IAutoMovieGeometryPartCompiled.IPort,
): IAutoMovieFrameReference {
  const linkFrame: IAutoMovieFrameReference =
    port.link === compiled.rootLink
      ? { type: "body", body }
      : { type: "body", body, frame: port.link };
  return {
    type: "offset",
    from: linkFrame,
    by: {
      position: port.frame.translation,
      rotation: port.frame.rotation,
    },
  };
}
