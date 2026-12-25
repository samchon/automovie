import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { AXES } from "./AXES";
import { softMatter } from "./softMatter";

/** Metres that a stop can be away from the origin of the world along each axis. */
const REACH: number = 20;
const LOOK = { color: "#3a332c", roughness: 0.8 } as const;

/**
 * A lead, a rope or a belt that is only drawn between the places that its stops are given: each stretch hangs in the curve of
 * its length, or is straight where the places are as far apart as that. Nothing of it is simulated.
 *
 * Each stop is a site with the axes of the world, which the acts of a case lead. It has no weight and touches nothing.
 */
export function hungLine({ id, matter, begins, stretches }: hungLine.ILine): IPlacedModel {
  const { radius }: softMatter.ICord = softMatter.CORDS[matter];
  const stops: readonly string[] = [begins, ...stretches.map(({ to }) => to)];
  const knot = (stop: string): string => `${stop} knot`;
  const declaration: IAutoMovieModelDeclaration = {
    type: "model", location: here(), id, name: "line between its stops", draw: { family: "line", units: {} },
    parts: stops.map((stop) => ({ id: knot(stop), drawn: true, ...LOOK, shape: { type: "sphere", radius } })),
    // At rest they lie nearer than any stretch is long, and not at one place.
    connections: stops.map((stop, index) => ({ parent: { part: null, offset: { y: -0.01 * index } }, child: { part: knot(stop) } })),
    joints: stops.flatMap((stop) => ([["x", AXES.left], ["y", AXES.up], ["z", AXES.ahead]] as const).map(([axis, along], index, axes) => ({
      id: `${stop} ${axis}`, kind: "slider" as const, at: { part: null, facing: { out: axis === "y" ? AXES.ahead : AXES.up, along } },
      travel: REACH, reverse: REACH, carries: index === axes.length - 1 ? [knot(stop)] : [], rides: index === 0 ? null : `${stop} ${axes[index - 1]![0]}`,
    }))),
    sites: stops.map((stop) => ({ id: stop, at: { part: knot(stop) }, surface: { type: "point" as const } })),
    lines: stretches.map(({ to, length }, index) => ({ id: `${to} stretch`, ...LOOK, from: { part: knot(stops[index]!) }, to: { part: knot(to) }, radius, ...(length === undefined ? {} : { length }) })),
    physics: null,
  };
  return placeModel({ declaration, at: ORIGIN, fixed: true });
}
export namespace hungLine {
  /** What it is made of, and its stops in their order. */
  export interface ILine {
    readonly id: string;

    /** Gives its thickness. */
    readonly matter: softMatter.Cord;

    /** The first stop. */
    readonly begins: string;

    /** The other stops. */
    readonly stretches: readonly IStretch[];
  }

  /** From the stop before to a further one. */
  export interface IStretch {
    readonly to: string;

    /** Metres of the line between both. It is drawn tight when absent. */
    readonly length?: number;
  }
}
