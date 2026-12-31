import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type { AutoMovieArchetypeShirt } from "../../../../../templates/garments/AutoMovieArchetypeShirt";
import type { IGarmentPart } from "../garment-pattern/IGarmentPart";
import { neckReach } from "./neckReach";

const SIDES = ["left", "right"] as const;

/**
 * Fit a collar with a lapel in each front to the neckline and sew it on. `<side>.neckFront`
 * is the length of the lapel's seam from the front's edge and `<side>.neckBack` the one
 * from the shoulder to the centre back. A collar that comes down the front has
 * `<side>.neckSide` between them, along the run `neck` of the front, and the lapel then
 * lies along `neck.lapel`.
 */
export function fitCollarPart({
  body: params,
  front,
  back,
  down,
}: AutoMovieArchetypeShirt.IFitCollarOptions): Required<Pick<IGarmentPart, "figures" | "unknowns" | "solve" | "seams">> {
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
    // A run's length is found from a stated start and within a stated bound.
    figures: neckReach(params),
    unknowns: SIDES.flatMap((side) =>
      stretches(side).map(({ unknown }) => ({
        id: `${side}.${unknown}`,
        from: typeof params.halfNeck === "number" ? params.halfNeck : "halfNeck",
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
      stretches(side).map(({ unknown, piece, run, neck }) => AutoMovieArchetypeGarmentSeam.join({
        id: `${side}.${unknown}`,
        a: {
          spans: [{ panel: piece, edge: run, from: 0, to: 1 }],
          runs: [{ piece, run }],
        },
        b: {
          spans: (side === "left" ? [...neck].reverse() : neck).map(([name, edge]) => ({
            panel: `${side}.${name}`,
            edge,
            from: 0,
            to: 1,
          })),
          runs: (side === "left" ? [...neck].reverse() : neck).map(([name, edge]) => ({
            piece: `${side}.${name}`,
            run: edge,
          })),
        },
      }).seams![0]!),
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
