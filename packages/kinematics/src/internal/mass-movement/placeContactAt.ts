import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedPieces,
  IAutoMovieRigidTransform,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IMovingContact } from "./IMovingContact";
import type { ISitePlace } from "./ISitePlace";
import { outlineContactArea } from "./outlineContactArea";
import { readContactAt } from "./readContactAt";
import { readLinkFrame } from "./readLinkFrame";

/** Give the contact at one second, or null when the sliding patches no longer intersect. */
export function placeContactAt(
  contact: IMovingContact,
  second: number,
  side: AutoMovieCompilerSide,
  missed?: (face: AutoMovieKinematicsMassSupport.IContact) => void,
): AutoMovieKinematicsMassSupport.IContact | null {
  const at: AutoMovieKinematicsMassSupport.IContact = readContactAt(
    contact,
    { begin: second, end: second, side },
    0,
  );
  if (contact.patches) {
    const { sites, motions, tolerance } = contact.patches;
    const moved = (i: 0 | 1): ISitePlace => {
      const site = sites[i];
      const motion = motions[i];
      return motion
        ? {
            ...site,
            at: Rigid.prepareCompose(displacement(motion, second, side))(
              site.at,
            ),
          }
        : site;
    };
    const bearer = moved(0);
    const area = outlineContactArea(bearer, moved(1), tolerance);
    if (typeof area !== "string") return { ...at, ...area };
    // A separated patch exerts no force. Retain its bearing face solely
    // to measure how far an externally moved centre has left the edge.
    if (missed && bearer.site?.surface.type === "patch") {
      const place = Rigid.preparePoint(bearer.at);
      missed({
        ...at,
        corners: bearer.site.surface.outline.map(({ x, z }) => place({ x, y: 0, z })),
        normal: Rigid.prepareDirection(bearer.at)({ x: 0, y: 1, z: 0 }),
        habit: null,
      });
    }
    return null;
  }
  if (!contact.moves) return at;
  const frame = displacement(contact.moves, second, side);
  const move: (point: Vector) => Vector = Rigid.preparePoint(frame);
  return {
    ...at,
    corners: at.corners.map(move),
    habit: at.habit && at.habit.map(move),
    normal: at.normal && Q.rotateVector(frame.rotation, at.normal),
  };
}

function displacement(
  { place, attitude }: IAutoMovieResolvedPieces,
  second: number,
  side: AutoMovieCompilerSide,
): IAutoMovieRigidTransform {
  const values: Float64Array = Float64Array.of(0, 0, 0, 0, 0, 0, 1);
  if (place) Cubic.readStagedCurve(place, second, side, values, undefined, 0);
  if (attitude)
    Cubic.readStagedCurve(attitude, second, side, values, undefined, 3);
  const { position, rotation: turned }: IAutoMovieRigidTransform = readLinkFrame(
    values,
    0,
  );
  return { position, rotation: Q.normalize(turned) };
}
