import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import type { AutoMovieArchetypeInstrument } from "../../models/music/AutoMovieArchetypeInstrument";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { BUGLE_MARCHING_BRASS } from "../percussion-geometry/BUGLE_MARCHING_BRASS";
import { BUGLE_BUILD } from "./BUGLE_BUILD";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";

type Dimension = AutoMovieArchetypeInstrument.Dimension;
type Size = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension>;

/** Turns a round part's own `+Y` to the model's `+X`, and to its `-X`. */
const FORWARD = { z: -90 } as const;
const BACKWARD = { z: 90 } as const;

/**
 * A bugle lying on its side, its tube folded in one plane at the height of the
 * bell's middle: from the mouthpiece forward on `+Z`, round the front bend, back
 * beside the bell's run and round the back bend into that run and the bell.
 */
export function createBugleArchetype(
  params: AutoMovieArchetypeBugle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeBugle.Affordance, Dimension> {
  const build: AutoMovieArchetypeBugle.IBuild = {
    ...BUGLE_BUILD,
    ...params.build,
  };
  const bell = quantity<Dimension>("bell");
  const rim: Size = scaled(0.5, bell);
  const bellZ: Size = scaled(-0.5, bell);
  const outer: number = params.tube / 2;
  const inner: number = outer * build.bore;
  const wall: number = outer - inner;
  const front: Size = scaled(0.5, quantity<Dimension>("length"));
  const back: Size = scaled(-0.5, quantity<Dimension>("length"));
  const throat: Size = difference(front, params.flare);
  // The run folded back lies this far inside the bell's.
  const fold: Size = scaled(build.fold, bell);
  const foldZ: Size = sum(bellZ, fold);
  const backBend: Size = scaled(0.5, fold);
  const frontBend: Size = scaled((1 - build.fold) / 2, bell);
  // Both bends stay between the mouthpiece's rim and the bell's throat.
  const backX: Size = sum(back, sum(backBend, outer));
  const frontX: Size = difference(throat, sum(frontBend, outer));
  const cup: number = build.mouthpiece.length * params.tube;
  const lipX: Size = sum(back, cup);
  const run = (id: string, from: Size, to: Size): Part => ({
    id,
    shape: {
      type: "tube",
      stations: [
        { y: 0, outer, inner },
        { y: difference(to, from), outer, inner },
      ],
    },
    color: BUGLE_MARCHING_BRASS,
  });
  // @todo No engine function sweeps a hollow section along a curve. Once one can,
  // the bends are as hollow as the runs; a torus is a solid bar.
  const bend = (id: string, radius: Size, from: number): Part => ({
    id,
    shape: {
      type: "torus",
      radius,
      tube: outer,
      arc: { from, to: from + 180 },
      round: true,
    },
    color: BUGLE_MARCHING_BRASS,
  });
  /** The bell's radius where it has opened by this share. */
  const opened = (share: number): Size => sum(
    (1 - share) * outer,
    scaled(share / 2, bell),
  );
  const rows = [{ along: 0, open: 0 }, ...build.bell, { along: 1, open: 1 }];
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "instrument",
    name: "bugle",
    draw: {
      family: "instrument",
      units: INSTRUMENT_BUILD_UNITS,
      seed,
      fixed: params,
      choices: { kind: { value: "bugle", options: INSTRUMENT_OPTIONS } },
      constraints: [
        {
          terms: { bell: build.fold },
          minimum: params.tube,
          reason: "The folded run lies beside the bell's.",
        },
        {
          terms: { bell: 1 - build.fold },
          minimum: params.tube,
          reason: "The folded run lies beside the mouthpiece's.",
        },
      ],
    },
    parts: [
      run("run-upper", lipX, frontX),
      bend("bend-front", frontBend, -90),
      run("run-middle", backX, frontX),
      bend("bend-back", backBend, 90),
      run("run-lower", backX, throat),
      {
        id: "bell",
        shape: {
          type: "tube",
          stations: rows.map(({ along, open }) => ({
            y: along * params.flare,
            outer: opened(open),
            inner: difference(opened(open), wall),
          })),
        },
        color: BUGLE_MARCHING_BRASS,
      },
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: 1.15 * outer, inner },
            { y: 0.65 * cup, outer: 0.9 * outer, inner: 0.35 * outer },
            { y: 0.8 * cup, outer: 0.9 * build.mouthpiece.wide * outer, inner: 0.35 * outer },
            {
              y: cup,
              outer: build.mouthpiece.wide * outer,
              inner: build.mouthpiece.cup * outer,
            },
          ],
        },
        color: "#e8e9ec",
      },
    ],
    connections: [
      placeAt<Dimension>("run-upper", { x: lipX, y: rim, z: rim }, undefined, FORWARD),
      placeAt<Dimension>("bend-front", { x: frontX, y: rim, z: scaled(0.5, fold) }),
      placeAt<Dimension>("run-middle", { x: backX, y: rim, z: foldZ }, undefined, FORWARD),
      placeAt<Dimension>("bend-back", { x: backX, y: rim, z: sum(bellZ, backBend) }),
      placeAt<Dimension>("run-lower", { x: backX, y: rim, z: bellZ }, undefined, FORWARD),
      placeAt<Dimension>("bell", { x: throat, y: rim, z: bellZ }, undefined, FORWARD),
      placeAt<Dimension>("mouthpiece", { x: lipX, y: rim, z: rim }, undefined, BACKWARD),
    ],
    relations: [
      // Neighbouring runs lie beside each other, and the bell flares clear of them.
      { type: "apart", things: ["run-middle"], from: ["run-upper", "run-lower"] },
      { type: "apart", things: ["bell"], from: ["run-middle", "run-upper", "bend-front"] },
      { type: "apart", things: ["mouthpiece"], from: ["bend-back", "run-middle"] },
    ],
    sites: touching([
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "run-upper",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        grip: "power",
        aperture: params.tube,
        length: difference(frontX, lipX),
      },
      {
        id: "mouthpiece",
        kind: "socket",
        at: {
          part: "mouthpiece",
          align: { y: "max" },
          facing: {
            out: { x: -1, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
          axes: "model",
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "metal" },
  };
}
