import type { AutoMovieArchetypeHoodie as Hoodie } from "../../models/garment/AutoMovieArchetypeHoodie";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";
import { HUEY_HOOD } from "./HUEY_HOOD";
import { hoodHalf } from "./hoodHalf";
import { hoodString } from "./hoodString";

const SIDES = ["left", "right"] as const;

/**
 * A hood of two halves, each as long at its base as its side of the neck, sewn
 * together from the nape over the crown. Over a front without a zipper it is sewn up
 * below the rim, and a zipper closes it there.
 */
export function hoodieHood(params: Hoodie.IParams): IGarmentPart {
  const closed: boolean = params.stations === undefined;
  const neck: readonly string[] = ["placket", "front", "back"];
  const up: boolean = params.hoodUp;
  const hood: Hoodie.IHood = { ...HUEY_HOOD, ...params.hood };
  const strings = params.strings && hoodString(params.strings, up);
  return {
    figures: [
      { id: "head", value: params.head },
      // Neither the front nor the back of the neckline is longer than the way
      // down the torso and out to the shoulder.
      ...SIDES.map((side) => ({
        id: `${side}.neckReach`,
        value: {
          type: "product" as const,
          values: [
            2,
            {
              type: "sum" as const,
              values: [params.torso, (params[side] ?? params.left).shoulder],
            },
          ],
        },
      })),
    ],
    unknowns: SIDES.map((side) => ({
      id: `${side}.hoodBase`,
      from: params.halfNeck,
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
      ...SIDES.map((side) => ({
        id: `${side}.hood`,
        a: [{ panel: `${side}.hood`, edge: "bottom", from: 0, to: 1 }],
        b: (side === "left" ? neck : [...neck].reverse()).map((name) => ({
          panel: `${side}.${name}`,
          edge: "neck",
          from: 1,
          to: 0,
        })),
      })),
      sewRuns("hood", "left.hood", "right.hood", ["back", "crown"]),
      ...(closed
        ? [sewRuns("chin", "left.hood", "right.hood", ["closure"])]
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
        id: "hoodRimFront",
        at: { type: "run", piece: "left.hood", run: "face", to: 1 / 4 },
      },
      ...(strings?.sites ??
        ([
          {
            type: "ledge",
            id: "drawstringLeft",
            at: { type: "run", piece: "left.hood", run: "face", from: 3 / 4 },
          },
          {
            type: "ledge",
            id: "drawstringRight",
            at: { type: "run", piece: "right.hood", run: "face", from: 3 / 4 },
          },
        ] as const)),
    ],
    limits: [
      ...(strings?.limits ?? []),
      ...garmentLimits("hood", hood, ["height", "closure", "depth"], { above: 0, reason: "a hood has a height and a depth" }),
      ...garmentLimits("hood", hood, ["angle", "cutback", "pitch", "handle"], { reason: "a share is a finite number" }),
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
              reason: "the head passes the neck of a pullover",
            },
          ]
        : []),
    ],
  };
}
