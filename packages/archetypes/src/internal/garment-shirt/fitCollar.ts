import type { AutoMovieArchetypeShirt as Shirt } from "../../models/garment/AutoMovieArchetypeShirt";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";

const SIDES = ["left", "right"] as const;

/**
 * Fit a collar with a lapel in each front to the neckline and sew it on. `<side>.neckFront`
 * is the length of the lapel's seam from the front's edge and `<side>.neckBack` the one
 * from the shoulder to the centre back. A collar that comes down the front has
 * `<side>.neckSide` between them, along the run `neck` of the front, and the lapel then
 * lies along `neck.lapel`.
 *
 * @param front The second word of the front pieces' names.
 * @param back The back piece.
 * @param down Whether the back piece comes down the fronts to meet the lapels.
 */
export function fitCollar(
  params: Pick<Shirt.IParams, "left" | "right" | "torso" | "halfNeck">,
  front: string,
  back: string,
  down: boolean,
): Required<Pick<IGarmentPart, "figures" | "unknowns" | "solve" | "seams">> {
  // Each stretch of the neckline with the run of the collar and those of the body, from the front's edge on.
  const stretches = (side: "left" | "right"): readonly IStretch[] => [
    {
      unknown: "neckFront",
      piece: `${side}.${front}`,
      run: "bottom",
      neck: [
        ["placket", "neck"],
        ["front", down ? "neck.lapel" : "neck"],
      ],
    },
    ...(down ? [{ unknown: "neckSide", piece: back, run: `bottom.${side}.front`, neck: [["front", "neck"]] as const }] : []),
    {
      unknown: "neckBack",
      piece: back,
      run: `bottom.${side}`,
      neck: [["back", "neck"]],
    },
  ];
  return {
    // No neckline is longer than the way down the torso and out to the shoulder.
    // @todo Waits for the engine to find a run's length without a start and a bound.
    figures: SIDES.map((side) => ({
      id: `${side}.neckReach`,
      value: {
        type: "sum",
        values: [params.torso, (params[side] ?? params.left).shoulder],
      },
    })),
    unknowns: SIDES.flatMap((side) =>
      stretches(side).map(({ unknown }) => ({
        id: `${side}.${unknown}`,
        from: params.halfNeck,
        below: `${side}.neckReach`,
      })),
    ),
    solve: SIDES.flatMap((side) =>
      stretches(side).map(({ unknown, piece, run, neck }) => ({
        unknowns: [`${side}.${unknown}`],
        lengths: [{
          runs: [{ piece, run }],
          equals: { runs: neck.map(([name, edge]) => ({ piece: `${side}.${name}`, run: edge })) },
        }],
      })),
    ),
    // A band walks against the neckline: on the left from the centre front to the
    // shoulder, on the right the other way.
    seams: SIDES.flatMap((side) =>
      stretches(side).map(({ unknown, piece, run, neck }) => ({
        id: `${side}.${unknown}`,
        a: [{ panel: piece, edge: run, from: 0, to: 1 }],
        b: (side === "left" ? neck : [...neck].reverse()).map(
          ([name, edge]) => ({ panel: `${side}.${name}`, edge, from: 1, to: 0 }),
        ),
      })),
    ),
  };
}

/** A stretch of one side's neckline and what is sewn along it. */
interface IStretch {
  readonly unknown: string;
  readonly piece: string;
  readonly run: string;
  /** Runs of the side's own pieces, from the front's edge on. */
  readonly neck: readonly (readonly [name: string, run: string])[];
}
