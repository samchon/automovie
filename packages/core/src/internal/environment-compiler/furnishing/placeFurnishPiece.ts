import type {
  IAutoMovieEnvironmentRelation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { identity } from "../../rotation/quaternion/identity";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import { alignEnvironmentSpan } from "../alignEnvironmentSpan";
import { measureEnvironmentMargin } from "../measureEnvironmentMargin";
import { FURNISH_SIDES } from "./FURNISH_SIDES";
import type { IFurnishBox } from "./IFurnishBox";
import type { IFurnishPiece } from "./IFurnishPiece";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishWall } from "./IFurnishWall";
import { boundFurnishArea } from "./boundFurnishArea";
import { standFurnishPiece } from "./standFurnishPiece";
import { turnFurnishBox } from "./turnFurnishBox";
import { turnFurnishQuarters } from "./turnFurnishQuarters";

/**
 * Place a piece by its relation. Every place is a product of frames, so none is
 * searched for.
 *
 * `wall`, `next` and `beside` with `toward` follow `resolveFurnishingPieces` of
 * automovie `aae68a6b2c` (`room-furnishing`), and `beside` takes the sides,
 * alignments of `place_relative` and `place_alignment_center` of Holodeck `362b8ed`
 * (`ai2holodeck/generation/floor_objects.py`, Apache-2.0). `beside` with `across`
 * stands an armchair past a coffee table as `createLivingRoomKit` of automovie
 * `aae68a6b2c` did, the table's rest depth with the gap on each side.
 *
 * @param name Its name in the furnishing.
 * @param piece The piece.
 * @param relation Its relation, or the move that stands in its place.
 * @param host The placed piece that the relation names.
 * @param walls The room's walls by edge.
 * @param report Takes the findings.
 * @returns The piece in its place, or null when its relation is refused.
 */
export function placeFurnishPiece(
  name: string,
  piece: IFurnishPiece,
  relation: IAutoMovieEnvironmentRelation,
  host: IFurnishPlaced | null,
  walls: ReadonlyMap<string, IFurnishWall>,
  report: (finding: IEnvironmentFinding) => void,
): IFurnishPlaced | null {
  const { box, bounds, path } = piece;
  const lowest: number = bounds.min.y;
  /** A piece stands on the floor, or where its own frame holds it above that. */
  const raise = (elevation: number = Math.max(lowest, 0)): number =>
    elevation - lowest;
  switch (relation.type) {
    case "at":
      return standFurnishPiece(
        name,
        piece,
        of(
          { x: relation.at.x, y: raise(relation.elevation), z: relation.at.z },
          turn(relation.heading),
        ),
        {},
      );
    case "wall": {
      const wall: IFurnishWall | undefined = walls.get(relation.wall);
      if (wall === undefined) {
        report({
          kind: "parameter",
          axis: `${path}.relation.wall`,
          value: relation.wall,
          reason: `the room has no edge "${relation.wall}"`,
          fix: "name one of its edges",
          feasible: { kind: "alternatives", values: [...walls.keys()] },
        });
        return null;
      }
      const alone: IFurnishPlaced = standFurnishPiece(
        name,
        piece,
        of({ x: 0, y: 0, z: 0 }, identity()),
        {},
      );
      const held: IFurnishBox =
        relation.withClear === true
          ? boundFurnishArea([alone, ...alone.free].flatMap(({ area }) => area))
          : box;
      const width: number = held.maxX - held.minX;
      return hang(
        wall,
        alignEnvironmentSpan(relation.along, wall.length, width) -
          width / 2 +
          box.minX -
          held.minX,
        relation.gap ?? 0,
        raise(relation.elevation),
      );
    }
    case "next": {
      const { wall, end }: IFurnishPlaced.IMount = host!.mount!;
      return hang(wall, end + (relation.gap ?? 0), 0, raise(relation.elevation));
    }
    case "beside": {
      const side: number = FURNISH_SIDES[relation.side];
      const near: IFurnishBox = turnFurnishBox(host!.piece.box, -side);
      // In the side's frame the other piece faces `-side`, and `+Z` leaves it.
      const faces: number = {
        same: -side,
        opposite: 2 - side,
        toward: 2,
        away: 0,
      }[relation.faces ?? "same"];
      const own: IFurnishBox = turnFurnishBox(box, faces);
      const gap: number = relation.gap ?? 0;
      const length: number = near.maxX - near.minX;
      const { x, z }: IAutoMovieVector3 = preparePoint({
        position: { x: 0, y: 0, z: 0 },
        rotation: turnFurnishQuarters(side),
      })({
        x:
          near.minX +
          alignEnvironmentSpan(relation.along, length, own.maxX - own.minX) -
          (own.minX + own.maxX) / 2,
        y: 0,
        // A piece across lies between, with the gap on each side of it.
        z:
          near.maxZ +
          gap +
          (relation.across === undefined ? 0 : piece.across + gap) -
          own.minZ,
      });
      const frame: IAutoMovieTransform = compose(
        host!.frame,
        of({ x, y: 0, z }, turnFurnishQuarters(side + faces)),
      );
      return standFurnishPiece(
        name,
        piece,
        { ...frame, translation: { ...frame.translation, y: raise(0) } },
        gap < 0 ? { under: host!.name } : {},
      );
    }
    case "on": {
      const { frame: site, ring } = piece.site!;
      const local: IAutoMovieTransform = of(
        { x: relation.at?.x ?? 0, y: -lowest, z: relation.at?.z ?? 0 },
        turn(relation.heading),
      );
      const margin: number = measureEnvironmentMargin(
        standFurnishPiece(name, piece, local, {}).area,
        [ring],
      );
      if (margin < -ENVIRONMENT_TOUCH) {
        const label: string = `"${relation.piece}/${relation.site}"`;
        report({
          kind: "site",
          axis: `${path}.relation`,
          value: margin,
          reason:
            margin === Number.NEGATIVE_INFINITY
              ? `"${name}" lies outside ${label}`
              : `"${name}" reaches ${-margin} m over the edge of ${label}`,
          fix: "move it, turn it or take a larger site",
        });
        return null;
      }
      return standFurnishPiece(
        name,
        piece,
        compose(compose(host!.frame, site), local),
        { rests: [host!.name, ...host!.rests] },
      );
    }
  }

  /** Put the back of the box against the wall's nearest face behind it. */
  function hang(
    wall: IFurnishWall,
    start: number,
    gap: number,
    height: number,
  ): IFurnishPlaced {
    const end: number = start + box.maxX - box.minX;
    const behind: IFurnishWall.IFace[] = wall.faces.filter(
      ({ from, to }): boolean =>
        to > start + ENVIRONMENT_TOUCH && from < end - ENVIRONMENT_TOUCH,
    );
    const depth: number = Math.max(
      ...(behind.length === 0 ? wall.faces : behind).map(
        (face): number => face.depth,
      ),
    );
    const point: IAutoMovieVector3 = preparePoint({
      position: wall.frame.translation,
      rotation: wall.frame.rotation,
    })({ x: (start + end) / 2, y: 0, z: depth });
    return standFurnishPiece(
      name,
      piece,
      compose(
        wall.frame,
        of(
          { x: start - box.minX, y: height, z: depth + gap - box.minZ },
          identity(),
        ),
      ),
      { mount: { wall, end, point: { x: point.x, y: point.z } } },
    );
  }
}

function turn(degrees: number = 0): IAutoMovieTransform["rotation"] {
  return axisAngle({ x: 0, y: 1, z: 0 }, degrees);
}
