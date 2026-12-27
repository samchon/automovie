import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieShapeWeight, IAutoMovieVector3 } from "@automovie/interface";

import type { IFaceColumn } from "./IFaceColumn";
import type { IFaceFrame } from "./IFaceFrame";
import type { IFaceKey } from "./IFaceKey";
import type { IFaceMark } from "./IFaceMark";
import { bandMesh } from "./bandMesh";
import { follow } from "./follow";
import { lensColumns } from "./lensColumns";
import { listLidKeys } from "./listLidKeys";
import { listOpenLids } from "./listOpenLids";

/**
 * Draw one eye as a white opening with a pupil on it.
 *
 * The lids narrow both. The pupil follows the turn of the eye, `twist` toward the left of the
 * person and `flexion` down, and its way up or down shrinks with the opening. All lengths are
 * shares of the drawn head.
 *
 * Own: those shares are a convention of the drawing that was measured on nobody.
 */
export function eyeMarks(
  { size, eyes, turning }: IFaceFrame,
  side: "left" | "right",
): readonly IFaceMark[] {
  const site: IAutoMovieVector3 = eyes[side];
  const named: "Left" | "Right" = side === "left" ? "Left" : "Right";
  const white = (opening: number): readonly IFaceColumn[] =>
    lensColumns([0, 0], EYE.breadth * size.x, EYE.height * size.y * opening);
  const pupil = (x: number, y: number, opening: number): readonly IFaceColumn[] =>
    lensColumns([x * size.x, y * size.y], PUPIL.breadth * size.x, PUPIL.height * size.y * opening);
  const open: IFaceKey["factors"] = listOpenLids(named);
  // The outer side of the left eye is the left of the person, and that of the right eye the right.
  const [leftward, rightward]: readonly [string, string] = side === "left" ? ["Out", "In"] : ["In", "Out"];
  return [
    {
      id: `face.eye.${side}`, site, material: "white",
      mesh: bandMesh(white(1), HEIGHT.eye * size.z, DEPTH * size.z, listLidKeys(named, white(SHUT), white(WIDE))),
    },
    {
      id: `face.pupil.${side}`, site, material: "ink",
      mesh: bandMesh(pupil(0, 0, 1), HEIGHT.pupil * size.z, DEPTH * size.z, [
        ...listLidKeys(named, pupil(0, 0, SHUT), pupil(0, 0, WIDE)),
        { name: "look.left", columns: pupil(PUPIL.aside, 0, 1), factors: [gaze("twist", 1, leftward)] },
        { name: "look.right", columns: pupil(-PUPIL.aside, 0, 1), factors: [gaze("twist", -1, rightward)] },
        { name: "look.up", columns: pupil(0, PUPIL.up, 1), factors: [gaze("flexion", -1, "Up"), ...open] },
        { name: "look.down", columns: pupil(0, -PUPIL.up, 1), factors: [gaze("flexion", 1, "Down"), ...open] },
      ]),
    },
  ];

  /** The share of the way of the pupil at a turn of the eye to one side of an axis. */
  function gaze(axis: "twist" | "flexion", way: 1 | -1, name: string): IAutoMovieShapeWeight.IFactor {
    if (!turning) return follow(`eyeLook${name}${named}`, AutoMovieGeometryMath.sin(TURN * RADIANS));
    const points = Array.from({ length: TURNS + 1 }, (_, i) => {
      const angle: number = (TURN * i) / TURNS;
      return { source: way * angle, output: AutoMovieGeometryMath.sin(angle * RADIANS) };
    });
    return {
      coordinate: { of: `${side}Eye`, axis },
      curve: { points: way > 0 ? points : points.reverse() },
    };
  }
}

/** Half axes of the white of the eye. */
const EYE = { breadth: 0.135, height: 0.082 } as const;

/** Half axes of the pupil, and its way at a turn of 90 degrees, as a ball seen from ahead shows it. */
const PUPIL = { breadth: 0.05, height: 0.048, aside: 0.085, up: 0.055 } as const;

/** Heights of the marks over the head, the pupil in front of the white. */
const HEIGHT = { eye: 0.025, pupil: 0.04 } as const;

/** Thickness of the marks. */
const DEPTH: number = 0.02;

/** The opening that closed lids leave, so that a line stays where the eye is. */
const SHUT: number = 0.025;

/** The opening of a raised lid. The eye then still ends below the resting brow. */
const WIDE: number = 1.3;

/** Greatest turn that the pupil still follows, degrees. Beyond it the pupil would leave the white. */
const TURN: number = 45;

/** Straight pieces of the curve of the sine up to that turn. They miss it by less than 0.1 % of the head. */
const TURNS: number = 3;

const RADIANS: number = Math.PI / 180;
