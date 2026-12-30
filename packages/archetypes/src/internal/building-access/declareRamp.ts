import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelRepeat,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { AutoMovieArchetypeRamp } from "../../models/architecture/structure/AutoMovieArchetypeRamp";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { RAMP_COLORS } from "./RAMP_COLORS";

type Dimension = AutoMovieArchetypeRamp.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Place = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

const SIDES = [
  { side: "left", sign: 1 },
  { side: "right", sign: -1 },
] as const;

/**
 * A solid wedge from the floor line to the crest and a landing level with the
 * rise, with a handrail beside each railed side.
 *
 * The wedge's lower front edge is the floor line itself, so its face runs down to
 * the floor without a step. A rail stands on posts against the ramp's outer side,
 * so the whole width stays clear between two rails. Its gripping top is
 * `railHeight` above the face: the sloped bar's axis lies its radius square below
 * that line, and a level bar goes on past either end.
 */
export function declareRamp(
  params: AutoMovieArchetypeRamp.IParams & Readonly<{ rail: AutoMovieArchetypeRamp.Rail }>,
  draw: IAutoMovieModelDraw<Dimension>,
  build: AutoMovieArchetypeRamp.IBuild,
): IAutoMovieModelDeclaration<AutoMovieArchetypeRamp.Affordance, Dimension> {
  const { id = "ramp", location, rail } = params;
  const rise = quantity<Dimension>("rise");
  const width = quantity<Dimension>("width");
  const run = quantity<Dimension>("run");
  const length = quantity<Dimension>("length");
  const diameter = quantity<Dimension>("railDiameter");
  const radius = scaled<Dimension>(0.5, diameter);
  const colors = { ...RAMP_COLORS, ...params.colors };
  const color: string = colors.ramp;
  /** The wedge cut along the run at one of its sides. */
  const section = (side: 1 | -1) => {
    const x = scaled(scaled<never>(0.5, side), width);
    return [
      { x, y: 0, z: 0 },
      { x, y: 0, z: run },
      { x, y: rise, z: run },
    ] as const;
  };
  // Up the slope, with `+Y` square out of it.
  const facing = {
    out: { x: 0, y: run, z: scaled(-1, rise) },
    along: { x: 0, y: rise, z: run },
  } as const;
  const parts: Node<IAutoMovieModelElement>[] = [];
  const repeats: Node<IAutoMovieModelRepeat>[] = [];
  const sites: Node<IAutoMovieModelSite<AutoMovieArchetypeRamp.Affordance>>[] =
    [];
  for (const { side, sign } of SIDES) {
    if (rail !== "both" && rail !== side) continue;
    const x = sum<Dimension>(
      scaled(scaled<never>(0.5, sign), width),
      scaled(scaled<never>(0.5, sign), diameter),
    );
    /** Where the sloped axis passes the upright plane at a place of the run. */
    const over = (z: 0 | typeof run) => ({
      part: null,
      cast: {
        from: {
          part: null,
          offset: { x, y: quantity<Dimension>("railHeight") },
          facing,
          reach: { y: scaled(-1, radius) },
        },
        toward: facing.along,
        stop: {
          plane: {
            part: null,
            offset: { z },
            facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
          },
          behind: true as const,
        },
      },
      axes: "model" as const,
    });
    const low = over(0);
    const high = over(run);
    const startZ = scaled<Dimension>(-1, build.extension);
    const start = { ...low, offset: { z: startZ } };
    const end = { ...high, offset: { z: build.extension } };
    const foot = (
      z: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    ): Place => ({
      part: null,
      offset: { x, z },
    });
    for (const [name, from, to] of [
      ["rail-foot", start, low],
      ["rail", low, high],
      ["rail-top", high, end],
      ["post-low", foot(startZ), start],
      ["post-high", foot(sum<Dimension>(run, build.extension)), end],
    ] as const)
      parts.push({
        id: `${name}-${side}`,
        color: colors.rail,
        shape: { type: "strut", radius, from, to },
      });
    parts.push({
      id: `post-${side}`,
      color: colors.rail,
      shape: {
        type: "strut",
        radius,
        from: {
          part: null,
          cast: {
            from: { part: null },
            toward: { x: 0, y: -1, z: 0 },
            stop: { plane: { part: "landing", align: { y: "min" } } },
          },
        },
        to: { part: null },
      },
    });
    repeats.push({
      parts: [`post-${side}`],
      at: { ...low, facing },
      course: { type: "line", along: "x", align: "min", length },
      spacing: { most: build.posts },
    });
    sites.push(
      {
        id: `${side}Rail`,
        symmetry: "round",
        at: { part: `rail-${side}`, axes: "model", facing },
        aperture: diameter,
        length: { between: [low, high] },
      },
      // The glide line of a hand along the sloped bar, foot to head.
      {
        id: `${side}Handrail`,
        symmetry: "round",
        at: { ...low, facing },
        to: high,
        aperture: diameter,
      },
    );
  }
  return {
    type: "model",
    ...(rail === "both" ? { rig: { symmetries: sidesAlike([["leftRail", "rightRail"], ["leftHandrail", "rightHandrail"]]) } } : {}),
    id,
    location,
    name: "ramp",
    draw,
    parts: [
      {
        id: "incline",
        color,
        shape: { type: "loft", outer: [section(-1), section(1)] },
      },
      {
        id: "landing",
        color,
        shape: { type: "box", width, height: rise, depth: build.landing },
      },
      ...parts,
    ],
    // The runs of a rail and its posts meet in their axes.
    fits: SIDES.filter(({ side }) => rail === "both" || rail === side).map((
      { side },
    ) => ({
      parts: ["rail-foot", "rail", "rail-top", "post-low", "post-high", "post"].map((
        bar,
      ) => `${bar}-${side}`),
      depth: radius,
    })),
    connections: [
      {
        parent: { part: null, offset: { z: run } },
        child: { part: "landing", align: { y: "min", z: "min" } },
      },
    ],
    repeats,
    sites: touching([
      {
        id: "slope",
        at: {
          part: "incline",
          offset: { y: scaled(0.5, rise), z: scaled(0.5, run) },
          facing: { out: facing.out, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: length,
      },
      {
        id: "top",
        at: {
          part: "landing",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        length: width,
      },
      {
        id: "landing",
        at: { part: "landing", align: { y: "max" } },
        width,
        depth: build.landing,
      },
      ...sites,
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "wood",
    },
  };
}
