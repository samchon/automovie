import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeSkirt as Skirt } from "../../garment/AutoMovieArchetypeSkirt";
import { GARMENT_QUARTERS } from "../garment-pattern/GARMENT_QUARTERS";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { skirtPoints } from "./skirtPoints";
import { skirtTop } from "./skirtTop";

type Face = "front" | "back";
type Side = "left" | "right";

const FACES: readonly Face[] = ["front", "back"];

/** Straight pieces each curve is drawn with. */
const SEGMENTS: number = 8;

/**
 * A skirt of a front and a back, the centre of the waist at the origin and the
 * hem below it, each panel with one dart per quarter.
 *
 * Both panels follow the fitted skirt of maria-korosteleva/GarmentCode
 * `d449629979` (MIT, Maria Korosteleva), `FittedSkirtPanel` in
 * `assets/garment_programs/skirt_paneled.py`, whose lines the steps name. What a
 * quarter's hip has over its waist goes to the side seam by the hip's inclination and to the
 * dart for the rest (127-133 and 243-246). The back is longer over the hip, and
 * its side seams are eased into the front's there (359 and 237-238).
 *
 * @param limits What the measures behind the draft must keep besides.
 */
export function declareSkirt(
  draft: Skirt.IDraft,
  limits: readonly IAutoMovieGarmentLimit[] = [],
): IAutoMovieGarmentDeclaration {
  const { length, hipDrop, density, spacing } = draft;
  const { seam, hem, waist } = draft.allowances ?? { seam: 0, hem: 0, waist: 0 };
  const quarters = {
    front: { left: draft.frontLeft, right: draft.frontRight },
    back: { left: draft.backLeft, right: draft.backRight },
  };
  return {
    name: "skirt",
    density,
    spacing,
    pieces: FACES.map((face): IAutoMovieGarmentDeclaration.IPiece => {
      const [plus, minus]: readonly [Side, Side] =
        face === "front" ? ["left", "right"] : ["right", "left"];
      const curve = { segments: SEGMENTS, allowance: seam };
      const band = { allowance: waist, opening: "waist" };
      return {
        id: face,
        grain: { x: 0, y: -1 },
        // 230.
        placement: {
          pivot: "centre",
          translation: { x: 0, y: 0, z: GARMENT_STAND.bottoms[face] },
          turn: { y: face === "front" ? 0 : 180 },
        },
        points: [
          {
            type: "point",
            id: "centre",
            x: 0,
            y: skirtTop(draft, quarters[face][plus], face).rise,
          },
          ...skirtPoints(draft, quarters[face][plus], face, plus, 1),
          ...skirtPoints(draft, quarters[face][minus], face, minus, -1),
        ],
        runs: [
          // The waist, 162.
          { id: `waist.${plus}`, from: `${plus}.waist`, ...band },
          { id: `waist.${minus}`, from: "centre", ...band },
          // The sides, 146-159 and 165-184.
          {
            id: `${minus}.hip`,
            from: `${minus}.waist`,
            bend: `${minus}.above`,
            ...curve,
          },
          {
            id: minus,
            from: `${minus}.seat`,
            bend: `${minus}.below`,
            notches: [{ id: `${minus}-hip`, at: 0 }],
            ...curve,
          },
          // 187-188.
          { id: "hem", from: `${minus}.hem`, allowance: hem, opening: "hem" },
          {
            id: plus,
            from: `${plus}.hem`,
            bend: `${plus}.below`,
            notches: [{ id: `${plus}-hip`, at: 1 }],
            ...curve,
          },
          {
            id: `${plus}.hip`,
            from: `${plus}.seat`,
            bend: `${plus}.above`,
            ...curve,
          },
        ],
        // Each as far from the panel's centre, 280-289.
        darts: ([plus, minus] as const).flatMap((side) => {
          const { intake, depth } = skirtTop(draft, quarters[face][side], face);
          return intake > 0
            ? [
                {
                  run: `waist.${side}`,
                  at: quarters[face][side].centre,
                  from: side === plus ? ("end" as const) : ("start" as const),
                  intake,
                  depth,
                },
              ]
            : [];
        }),
      };
    }),
    // The notch at the hip keeps the ease above it.
    seams: [
      {
        ...sewRuns("left", "front", "back", ["left", "left.hip"]),
        ease: "spread",
      },
      {
        ...sewRuns("right", "front", "back", ["right.hip", "right"]),
        ease: "spread",
      },
    ],
    holds: [{ opening: "waist" }],
    limits: [
      ...limits,
      ...garmentLimits("", draft, ["length", "flare", "density", "spacing"], {
        above: 0,
        reason: "a measure is positive",
      }),
      ...garmentLimits("", draft, ["inclination", "lowAngle"], {
        above: -90,
        below: 90,
        reason: "a lean from the plumb line stays under a right angle",
      }),
      {
        path: "hipDrop",
        value: hipDrop,
        above: 0,
        below: length,
        reason: "the hip lies between the waist and the hem",
      },
      ...garmentLimits("allowances", { seam, hem, waist }, ["seam", "hem", "waist"], {
        minimum: 0,
        reason: "a cut line lies outside its stitch line",
      }),
      ...GARMENT_QUARTERS.flatMap((name) => [
        ...garmentLimits(name, draft[name], ["waist", "hip", "centre"], {
          above: 0,
          reason: "a measure is positive",
        }),
        {
          path: `${name}.depth`,
          value: draft[name].depth,
          above: 0,
          below: hipDrop,
          reason: "a dart ends above the hip",
        },
        {
          path: `${name}.hip`,
          value: draft[name].hip - draft[name].waist,
          minimum: 0,
          reason: "the hip is no narrower than the waist",
        },
      ]),
    ],
  };
}
