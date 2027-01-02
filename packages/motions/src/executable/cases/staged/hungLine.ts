import { type AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypePart } from "@automovie/archetypes";
import type {
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";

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
  const xyz = ({ x, y, z }: IAutoMovieVector3): AutoMovieArchetypeLocalFrame.Point => [x, y, z];
  const at = (point: IAutoMovieVector3): AutoMovieArchetypeContact.Site["frame"] =>
    AutoMovieArchetypeLocalFrame.turns(xyz(point), []);
  const origin = at({ x: 0, y: 0, z: 0 });
  const site = (frame: AutoMovieArchetypeContact.Site["frame"]): AutoMovieArchetypeContact.Site => ({
    frame,
    surface: { type: "point" },
  });
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAxis> = {};
  const controls: Record<string, { readonly joint: string }> = {};
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  const rootPorts: Record<string, IAutoMoviePartPort> = {};
  const axes = [["x", xyz(AXES.left), xyz(AXES.up)], ["y", xyz(AXES.up), xyz(AXES.ahead)], ["z", xyz(AXES.ahead), xyz(AXES.up)]] as const;
  for (const [index, stop] of stops.entries()) {
    const xKey = `${stop} x`;
    const yKey = `${stop} y`;
    const zKey = `${stop} z`;
    rootPorts[xKey] = {
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], axes[0]![1], axes[0]![2]),
      accepts: "support",
    };
    const xFrame = `${stop} x frame`;
    const yFrame = `${stop} y frame`;
    uses[xFrame] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      xIn: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], axes[0]![1], axes[0]![2]), accepts: "base" },
      yOut: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], axes[1]![1], axes[1]![2]), accepts: "support" },
    }));
    uses[yFrame] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      yIn: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], axes[1]![1], axes[1]![2]), accepts: "base" },
      zOut: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], axes[2]![1], axes[2]![2]), accepts: "support" },
    }));
    uses[knot(stop)] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "sphere", radius },
        ...LOOK,
        weight: { type: "drawing" },
      } as IAutoMoviePartLeaf["element"],
      // At rest the knots lie nearer than any stretch is long, and not at one place.
      ports: {
        anchor: { frame: origin, accepts: "both" },
        zIn: { frame: AutoMovieArchetypeLocalFrame.facing([0, 0.01 * index, 0], axes[2]![1], axes[2]![2]), accepts: "base" },
      },
      sites: { [stop]: site(origin) },
    }));
    joins[xKey] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("root", xKey),
      AutoMovieArchetypePart.ref(xFrame, "xIn"),
      [-REACH, REACH],
    );
    joins[yKey] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref(xFrame, "yOut"),
      AutoMovieArchetypePart.ref(yFrame, "yIn"),
      [-REACH, REACH],
    );
    joins[zKey] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref(yFrame, "zOut"),
      AutoMovieArchetypePart.ref(knot(stop), "zIn"),
      [-REACH, REACH],
    );
    controls[xKey] = { joint: xKey };
    controls[yKey] = { joint: yKey };
    controls[zKey] = { joint: zKey };
    sites[stop] = AutoMovieArchetypePart.ref(knot(stop), stop);
  }
  const lines = Object.fromEntries(stretches.map(({ to, length }, index) => [
    `${to} stretch`,
    {
      ...LOOK,
      radius,
      ...(length === undefined ? {} : { length }),
      from: { at: AutoMovieArchetypePart.ref(knot(stops[index]!), "anchor") },
      to: { at: AutoMovieArchetypePart.ref(knot(to), "anchor") },
    },
  ]));
  const declaration: IAutoMoviePartModel = AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts)),
      ...uses,
    },
    joins,
    controls,
    sites,
    lines,
  })), here());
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
