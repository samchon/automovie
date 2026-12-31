import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeHoodie } from "../../../../../templates/garments/AutoMovieArchetypeHoodie";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { GARMENT_STAND } from "../garment-pattern/GARMENT_STAND";
import { garmentDifference } from "../garment-pattern/garmentDifference";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { neckReach } from "../garment-shirt/neckReach";
import { HUEY_HOOD } from "./HUEY_HOOD";
import { hoodHalf } from "./hoodHalf";
import { hoodString } from "./hoodString";

const SIDES = ["left", "right"] as const;

/**
 * A hood of two halves, each as long at its base as its side of the neck, sewn
 * together from the nape over the crown. Over a front without a zipper it is sewn up
 * below the rim, and a zipper closes it there.
 */
export function hoodieHood(
  params: AutoMovieArchetypeHoodie.IParams<IAutoMovieGarmentDeclaration.Formula>,
): IGarmentPart {
  const closed: boolean = params.stations === undefined;
  const neck: readonly string[] = ["placket", "front", "back"];
  const up: boolean = params.hoodUp;
  const hood: AutoMovieArchetypeHoodie.IHood = { ...HUEY_HOOD, ...params.hood };
  const strings = params.strings && hoodString(params.strings, up);
  return {
    figures: [
      { id: "head", value: params.head },
      ...(up ? [] : [{ id: "hood.back", value: garmentDifference(GARMENT_STAND.bodice.back, GARMENT_STAND.hood) }]),
      ...(strings?.figures ?? []),
      { id: "hood.chin", value: { type: "sum", values: [90, hood.angle] } },
      { id: "hood.pitch", value: { type: "product", values: ["head", hood.height, hood.pitch] } },
      ...neckReach(params),
    ],
    unknowns: SIDES.map((side) => ({
      id: `${side}.hoodBase`,
      from: typeof params.halfNeck === "number" ? params.halfNeck : "halfNeck",
      below: `${side}.neckReach`,
    })),
    solve: SIDES.map((side) => ({
      unknowns: [`${side}.hoodBase`],
      lengths: [
        {
          runs: [{ piece: `${side}.hood`, run: "bottom" }],
          equals: {
            runs: neck.map((name) => ({ piece: `${side}.${name}`, run: "neck" })),
          },
        },
      ],
    })),
    pieces: [
      ...SIDES.map((side) =>
        hoodHalf({
          hood,
          side,
          up,
          closed,
          string: params.strings?.width,
          allowance: params.allowance.neck,
          segments: params.segments,
        }),
      ),
      ...(strings?.pieces ?? []),
    ],
    folds: strings?.folds,
    seams: [
      ...(strings?.seams ?? []),
      // A base walks against the neckline: on the left from the centre front to
      // the nape, on the right the other way.
      ...SIDES.flatMap((side) => AutoMovieArchetypeGarmentSeam.join({
        id: `${side}.hood`,
        a: {
          spans: [{ panel: `${side}.hood`, edge: "bottom", from: 0, to: 1 }],
          runs: [{ piece: `${side}.hood`, run: "bottom" }],
        },
        b: {
          spans: (side === "left" ? [...neck].reverse() : neck).map((name) => ({
            panel: `${side}.${name}`,
            edge: "neck",
            from: 0,
            to: 1,
          })),
          runs: (side === "left" ? [...neck].reverse() : neck).map((name) => ({
            piece: `${side}.${name}`,
            run: "neck",
          })),
        },
      }).seams!),
      ...AutoMovieArchetypeGarmentSeam.sew({
        id: "hood",
        a: "left.hood",
        b: "right.hood",
        runs: ["back", "crown"],
      }).seams!,
      ...(closed
        ? AutoMovieArchetypeGarmentSeam.sew({
            id: "chin",
            a: "left.hood",
            b: "right.hood",
            runs: ["closure"],
          }).seams!
        : []),
    ],
    closures: closed
      ? []
      : [
          // The zipper ends where the hood begins.
          {
            id: "hood",
            left: { panel: "left.hood", point: { x: 0, y: 0 } },
            right: { panel: "right.hood", point: { x: 0, y: 0 } },
          },
        ],
    sites: [
      {
        type: "ledge",
        id: "hoodCrown",
        at: { type: "run", piece: "left.hood", run: "crown", from: 1 / 2 },
      },
      {
        type: "ledge",
        id: "frontHoodEdge",
        at: { type: "run", piece: "left.hood", run: "face", to: 1 / 4 },
      },
      ...(strings?.sites ?? []),
    ],
    limits: [
      ...(strings?.limits ?? []),
      ...garmentLimits("hood", hood, ["height", "closure", "depth"], { above: 0, reason: "a hood has a height and a depth" }),
      {
        path: "head",
        value: params.head,
        above: 0,
        reason: "a measure is positive",
      },
      ...(closed
        ? [
            {
              path: "head",
              value: { at: 0, plus: { "left.hoodBase": 1, "right.hoodBase": 1 } },
              minimum: params.head,
              reason: "the pullover neckline must be at least as long as the head girth",
            },
          ]
        : []),
    ],
  };
}
