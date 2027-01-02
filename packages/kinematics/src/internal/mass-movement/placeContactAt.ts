import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { directionsBetween } from "../frame-moving/directionsBetween";
import { frameFromDirections } from "../frame-moving/frameFromDirections";
import { IContactMotion } from "./IContactMotion";
import type { IMovingContact } from "./IMovingContact";
import type { ISitePlace } from "./ISitePlace";
import { outlineContactArea } from "./outlineContactArea";
import { prepareContactTransport } from "./prepareContactTransport";
import { readContactAt } from "./readContactAt";
import { readLinkFrame } from "./readLinkFrame";

/**
 * Give the contact at one second, or null when the sliding patches no longer intersect.
 *
 * @param placed Identify newly constructed preferred points before any later contact is read.
 */
export function placeContactAt(
  contact: IMovingContact,
  second: number,
  side: AutoMovieCompilerSide,
  missed?: (face: AutoMovieKinematicsMassSupport.IContact) => void,
  placed?: (face: AutoMovieKinematicsMassSupport.IContact) => void,
): AutoMovieKinematicsMassSupport.IContact | null {
  const at: AutoMovieKinematicsMassSupport.IContact = readContactAt(
    contact,
    { begin: second, end: second, side },
    0,
  );
  if (contact.patches) {
    const { sites, motions, tolerance } = contact.patches;
    const base = motions[0] && displacement(motions[0], second, side);
    const own = motions[1] && displacement(motions[1], second, side);
    if ((motions[0] && !base) || (motions[1] && !own)) return null;
    const bearer: ISitePlace = base
      ? {
          ...sites[0],
          at: AutoMovieGeometryRigidTransform.prepareCompose(base)(sites[0].at),
          solid: sites[0].solid && {
            ...sites[0].solid,
            at: AutoMovieGeometryRigidTransform.prepareCompose(base)(sites[0].solid.at),
          },
        }
      : sites[0];
    const other = sites[1];
    // A translation error of the posed limb is a missed pin. It cannot
    // move the support polygon along the bearing face.
    const face: ISitePlace = contact.patches.placement
      ? { ...other, at: placeFace(contact.patches.placement, base, own) }
      : contact.patches.pinned
        ? { ...other, at: {
            position: base ? AutoMovieGeometryRigidTransform.preparePoint(base)(other.at.position) : other.at.position,
            rotation: own ? AutoMovieGeometryQuaternion.multiply(own.rotation, other.at.rotation) : other.at.rotation,
          } }
        : own ? { ...other, at: AutoMovieGeometryRigidTransform.prepareCompose(own)(other.at) } : other;
    const area = outlineContactArea(bearer, face, tolerance, undefined, contact.patches.surfaces);
    if (typeof area !== "string") {
      const face: AutoMovieKinematicsMassSupport.IContact = { ...at, ...area };
      // Only giveArea constructs preferred points, all in fresh world coordinates.
      if (area.habit) placed?.(face);
      return face;
    }
    // A separated patch exerts no force. Retain its bearing face solely
    // to measure how far an externally moved centre has left the edge.
    if (missed && bearer.site?.surface.type === "patch") {
      const place = AutoMovieGeometryRigidTransform.preparePoint(bearer.at);
      missed({
        ...at,
        corners: bearer.site.surface.outline.map(({ x, z }) => place({ x, y: 0, z })),
        normal: AutoMovieGeometryRigidTransform.prepareDirection(bearer.at)({ x: 0, y: 1, z: 0 }),
        habit: null,
      });
    }
    return null;
  }
  if (!contact.moves) return at;
  const frame = displacement(contact.moves, second, side);
  if (!frame) return null;
  const move: (point: IAutoMovieVector3) => IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(frame);
  return {
    ...at,
    corners: at.corners.map(move),
    habit: at.habit && at.habit.map(move),
    normal: at.normal && AutoMovieGeometryQuaternion.rotateVector(frame.rotation, at.normal),
  };
}

/** Follow only the free components of the actual relative motion. A missed
 * held rotation cannot turn a footprint into an edge or a point. */
function placeFace(
  { bearing, borne, offset, facing, reversed, held }: IMovingContact.IPlacement,
  base: IAutoMovieRigidTransform | null,
  own: IAutoMovieRigidTransform | null,
): IAutoMovieRigidTransform {
  const under = base ? AutoMovieGeometryRigidTransform.prepareCompose(base)(bearing) : bearing;
  const over = own ? AutoMovieGeometryRigidTransform.prepareCompose(own)(borne) : borne;
  const a = reversed ? over : under;
  const b = reversed ? under : over;
  const actual = directionsBetween(a, AutoMovieGeometryRigidTransform.prepareCompose(b)(facing));
  for (const [index, value] of held.entries())
    if (value !== null) actual[index] = value;
  const between = frameFromDirections(actual);
  const resolved = reversed
    ? AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.prepareCompose(under)(facing))(AutoMovieGeometryRigidTransform.inverse(between))
    : AutoMovieGeometryRigidTransform.prepareCompose(AutoMovieGeometryRigidTransform.prepareCompose(under)(between))(AutoMovieGeometryRigidTransform.inverse(facing));
  return AutoMovieGeometryRigidTransform.prepareCompose(resolved)(offset);
}

function displacement(
  { place, attitude, transport, interval }: IContactMotion,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieRigidTransform | null {
  if (transport) {
    const read = prepareContactTransport(transport, interval);
    const pose = read[IContactMotion.displacement];
    return pose ? pose(second, side) : read(second, side)?.at ?? null;
  }
  const values: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  if (place) AutoMovieGeometryCubicPieceOperations.readStagedCurve(place, second, side, values, undefined, 0);
  if (attitude)
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(attitude, second, side, values, undefined, 3);
  const { position, rotation: turned }: IAutoMovieRigidTransform = readLinkFrame(
    values,
    0,
  );
  return { position, rotation: AutoMovieGeometryQuaternion.normalize(turned) };
}
