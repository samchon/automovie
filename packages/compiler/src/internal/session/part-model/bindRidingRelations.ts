import {
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryTransform,
  type IAutoMovieGeometryPartCompiled,
  type IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieFrameReference,
  IAutoMoviePartAttachment,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
  IAutoMovieStagingGroup,
  IAutoMovieStagingRelation,
  IAutoMovieStagingStatement,
  IAutoMovieTransform,
} from "@automovie/interface";

/**
 * Synthesize rigid riding relations for non-fixed staged bodies replacing part occurrences
 * inside a riding child space whose carrying part is replaced by a moving staged body (#8811).
 *
 * Performs zero work when `placed.ridingPlaces` is absent or empty. Bodies that are fixed,
 * explicitly attached as `base`, or explicitly targeted by authored statements keep their own
 * motion without adding a conflicting rigid hold.
 */
export function bindRidingRelations(props: {
  readonly bodies: readonly IAutoMovieStagingBody[];
  readonly placed: IAutoMovieGeometryPartSpaceCompiled;
  readonly standsFor: ReadonlyMap<string, string>;
  readonly compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>;
  readonly statements: readonly IAutoMovieStagingGroup[];
  readonly attachments: readonly IAutoMoviePartAttachment[];
  readonly startId: string;
  readonly endId: string;
  readonly internalId: (stem: string) => string;
}): {
  readonly relations: readonly IAutoMovieStagingRelation[];
  readonly metadataById: ReadonlyMap<
    string,
    { readonly support: string; readonly base: string }
  >;
  readonly carrierLinksByBody: ReadonlyMap<string, ReadonlySet<string>>;
} {
  const ridingPlaces = props.placed.ridingPlaces;
  if (!ridingPlaces || ridingPlaces.length === 0) {
    return {
      relations: [],
      metadataById: new Map(),
      carrierLinksByBody: new Map(),
    };
  }

  const carrierLinksByBody = new Map<string, Set<string>>();
  const ridingByKey = new Map<
    string,
    IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
  >();
  for (const ride of ridingPlaces) {
    ridingByKey.set(JSON.stringify(ride.path), ride);
    const carrierBodyId = props.standsFor.get(JSON.stringify(ride.part));
    if (carrierBodyId === undefined) continue;
    const compiled = props.compiledByBody.get(carrierBodyId);
    let linkSet = carrierLinksByBody.get(carrierBodyId);
    if (!linkSet) {
      linkSet = new Set();
      carrierLinksByBody.set(carrierBodyId, linkSet);
    }
    const portLink =
      ride.port !== null && compiled && Object.hasOwn(compiled.ports, ride.port)
        ? compiled.ports[ride.port]!.link
        : compiled?.rootLink ?? "root";
    linkSet.add(portLink);
  }

  const occByKey = new Map<
    string,
    IAutoMovieGeometryPartSpaceCompiled.IOccurrence
  >();
  for (const occ of props.placed.occurrences) {
    occByKey.set(JSON.stringify(occ.path), occ);
  }

  const attachedBases = new Set<string>(
    props.attachments.map((att) => att.base.body),
  );
  const authoredTargets = collectTargetedBodies(props.statements);

  const relations: IAutoMovieStagingRelation[] = [];
  const metadataById = new Map<
    string,
    { readonly support: string; readonly base: string }
  >();

  for (let i: number = 0; i < props.bodies.length; ++i) {
    const body = props.bodies[i]!;
    if (
      body.fixed ||
      body.replaces === undefined ||
      body.replaces.iterations.length > 0 ||
      attachedBases.has(body.id) ||
      authoredTargets.has(body.id)
    ) {
      continue;
    }

    const occPath = body.replaces.path;
    const bodyOcc = occByKey.get(JSON.stringify(occPath));
    if (!bodyOcc) continue;

    // Locate deepest riding ancestor space containing `occPath`.
    let deepest: IAutoMovieGeometryPartSpaceCompiled.IRidingPlace | undefined;
    for (const ride of ridingPlaces) {
      if (ride.path.length >= occPath.length) continue;
      let match: boolean = true;
      for (let s: number = 0; s < ride.path.length; ++s) {
        if (ride.path[s] !== occPath[s]) {
          match = false;
          break;
        }
      }
      if (match && (!deepest || ride.path.length > deepest.path.length)) {
        deepest = ride;
      }
    }
    if (!deepest) continue;

    // Walk up the riding chain to the nearest ancestor carried by a distinct staged body.
    let carrierRide:
      | IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
      | undefined;
    let carrierBodyId: string | undefined;
    let cursor:
      | IAutoMovieGeometryPartSpaceCompiled.IRidingPlace
      | undefined = deepest;
    while (cursor !== undefined) {
      const candidateBody = props.standsFor.get(JSON.stringify(cursor.part));
      if (candidateBody !== undefined && candidateBody !== body.id) {
        carrierRide = cursor;
        carrierBodyId = candidateBody;
        break;
      }
      cursor =
        cursor.parentPath !== null
          ? ridingByKey.get(JSON.stringify(cursor.parentPath))
          : undefined;
    }
    if (carrierRide === undefined || carrierBodyId === undefined) continue;

    const carrierOcc = occByKey.get(JSON.stringify(carrierRide.part));
    const carrierCompiled = props.compiledByBody.get(carrierBodyId);
    if (!carrierOcc || !carrierCompiled) continue;

    let fromLink: IAutoMovieFrameReference = {
      type: "body",
      body: carrierBodyId,
    };
    let localOffset: IAutoMovieRigidTransform;
    if (
      carrierRide.port !== null &&
      Object.hasOwn(carrierCompiled.ports, carrierRide.port)
    ) {
      const portSpec = carrierCompiled.ports[carrierRide.port]!;
      const carrierPortRestWorld = AutoMovieGeometryTransform.compose(
        carrierOcc.worldFrame,
        portSpec.restFrame,
      );
      const relFromPort = AutoMovieGeometryRigidTransform.prepareRelative(
        toRigid(carrierPortRestWorld),
      )(toRigid(bodyOcc.worldFrame));
      localOffset = AutoMovieGeometryRigidTransform.prepareCompose(
        toRigid(portSpec.frame),
      )(relFromPort);
      if (portSpec.link !== carrierCompiled.rootLink) {
        fromLink = { type: "body", body: carrierBodyId, frame: portSpec.link };
      }
    } else {
      localOffset = AutoMovieGeometryRigidTransform.prepareRelative(
        toRigid(carrierOcc.worldFrame),
      )(toRigid(bodyOcc.worldFrame));
    }

    const relationId = props.internalId(`__part_ride_${body.id}`);
    metadataById.set(relationId, { support: carrierBodyId, base: body.id });
    relations.push({
      type: "relation",
      id: relationId,
      during: {
        type: "interval",
        from: { type: "instant", id: props.startId },
        to: { type: "instant", id: props.endId },
      },
      a: {
        type: "offset",
        from: fromLink,
        by: localOffset,
      },
      b: { type: "body", body: body.id },
      meet: "frames",
      lead: 1,
    });
  }

  return { relations, metadataById, carrierLinksByBody };
}

function collectTargetedBodies(
  statements: readonly IAutoMovieStagingStatement[],
): ReadonlySet<string> {
  const targeted = new Set<string>();
  const recordFrame = (ref: IAutoMovieFrameReference | undefined): void => {
    if (!ref) return;
    if (ref.type === "body") targeted.add(ref.body);
    else if (ref.type === "offset") recordFrame(ref.from);
  };
  const visit = (list: readonly IAutoMovieStagingStatement[]): void => {
    for (const stmt of list) {
      switch (stmt.type) {
        case "group":
          visit(stmt.statements);
          break;
        case "choice":
          for (const g of stmt.groups) visit(g.statements);
          break;
        case "cycle":
          for (const m of stmt.members) {
            visit(m.statements);
            if (m.before) visit(m.before);
            if (m.after) visit(m.after);
          }
          break;
        case "base":
        case "keys":
          targeted.add(stmt.body);
          break;
        case "relation":
          recordFrame(stmt.a);
          recordFrame(stmt.b);
          break;
        case "path":
          if ("frame" in stmt.course) recordFrame(stmt.course.frame);
          break;
        case "goal":
          if ("frame" in stmt.aim) recordFrame(stmt.aim.frame);
          if ("body" in stmt.aim && typeof stmt.aim.body === "string")
            targeted.add(stmt.aim.body);
          if (stmt.roots) for (const r of stmt.roots) targeted.add(r);
          if (stmt.by) for (const c of stmt.by) targeted.add(c.body);
          break;
        case "addition":
        case "condition":
        case "coupling":
        case "cut":
        case "influence":
        case "instant":
        case "lock":
        case "manner":
        case "meeting":
        case "release":
        case "replace":
        case "set":
        case "shape":
          break;
      }
    }
  };
  visit(statements);
  return targeted;
}

function toRigid(frame: IAutoMovieTransform): IAutoMovieRigidTransform {
  return { position: frame.translation, rotation: frame.rotation };
}
