import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBugle } from "../../models/music/AutoMovieArchetypeBugle";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { bentTube } from "../wind-instrument/bentTube";
import { BUGLE_BUILD } from "./BUGLE_BUILD";
import { BUGLE_COLORS } from "./BUGLE_COLORS";
import { INSTRUMENT_BUILD_UNITS } from "./INSTRUMENT_BUILD_UNITS";
import { INSTRUMENT_OPTIONS } from "./INSTRUMENT_OPTIONS";
import type { InstrumentDimension } from "./InstrumentDimension";

type Dimension = InstrumentDimension;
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
  const colors = { ...BUGLE_COLORS, ...params.colors };
  const { mouthpiece } = build;
  const bell = quantity<Dimension>("bell");
  const rim: Size = scaled(0.5, bell);
  const bellZ: Size = scaled(-0.5, bell);
  const outer = scaled<never>(0.5, params.tube);
  const inner = scaled<never>(build.bore, outer);
  const wall = difference<never>(outer, inner);
  const front: Size = scaled(0.5, quantity<Dimension>("length"));
  const back: Size = scaled(-0.5, quantity<Dimension>("length"));
  const throat: Size = difference(front, params.flare);
  // The run folded back lies this far inside the bell's.
  const fold: Size = scaled(build.fold, bell);
  const foldZ: Size = sum(bellZ, fold);
  const backBend: Size = scaled(0.5, fold);
  const remaining = difference<never>(1, build.fold);
  const frontBend: Size = scaled(remaining, rim);
  // Both bends stay between the mouthpiece's rim and the bell's throat.
  const backX: Size = sum(back, sum(backBend, outer));
  const frontX: Size = difference(throat, sum(frontBend, outer));
  const cup = scaled<never>(mouthpiece.length, params.tube);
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
    color: colors.tube,
  });
  /** A bend from one run toward the bell's side into the next one. */
  const bend = (id: string, radius: Size, x: Size, z: Size, ahead: 1 | -1) =>
    bentTube<Dimension>({
      id,
      from: { x, y: rim, z },
      middle: { x: 0, y: 0, z: -1 },
      side: { x: 0, y: ahead, z: 0 },
      radius,
      turn: 180,
      tube: outer,
      bore: build.bore,
      color: colors.tube,
    });
  const bendFront = bend("bend-front", frontBend, frontX, rim, 1);
  const bendBack = bend("bend-back", backBend, backX, foldZ, -1);
  /** The bell's radius where it has opened by this share. */
  const opened = (share: number): Size => sum(
    scaled<never>(difference<never>(1, share), outer),
    scaled(share, rim),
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
          terms: { bell: remaining },
          minimum: params.tube,
          reason: "The folded run lies beside the mouthpiece's.",
        },
        {
          terms: { length: 1, bell: scaled<never>(-0.5, remaining) },
          minimum: sum<never>(params.flare, sum<never>(outer, cup)),
          reason: "The mouthpiece's run reaches the front bend.",
        },
        {
          terms: { length: 1, bell: -0.5 },
          minimum: sum<never>(params.flare, params.tube),
          reason: "The folded run reaches from bend to bend.",
        },
      ],
    },
    parts: [
      run("run-upper", lipX, frontX),
      bendFront.part,
      run("run-middle", backX, frontX),
      bendBack.part,
      run("run-lower", backX, throat),
      {
        id: "bell",
        shape: {
          type: "tube",
          stations: rows.map(({ along, open }) => ({
            y: scaled<never>(along, params.flare),
            outer: opened(open),
            inner: difference(opened(open), wall),
          })),
        },
        color: colors.tube,
      },
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled<never>(mouthpiece.shank, outer), inner },
            {
              y: scaled<never>(mouthpiece.narrows, cup),
              outer: scaled<never>(mouthpiece.throat, outer),
              inner: scaled<never>(mouthpiece.bore, outer),
            },
            {
              y: scaled<never>(mouthpiece.opens, cup),
              outer: scaled<never>(mouthpiece.back, outer),
              inner: scaled<never>(mouthpiece.bore, outer),
            },
            {
              y: cup,
              outer: scaled<never>(mouthpiece.wide, outer),
              inner: scaled<never>(mouthpiece.cup, outer),
            },
          ],
        },
        color: colors.mouthpiece,
      },
    ],
    connections: [
      placeAt<Dimension>("run-upper", { x: lipX, y: rim, z: rim }, undefined, FORWARD),
      bendFront.connection,
      placeAt<Dimension>("run-middle", { x: backX, y: rim, z: foldZ }, undefined, FORWARD),
      bendBack.connection,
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
        symmetry: "round",
        at: {
          part: "run-upper",
          align: { y: "center" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: "y" },
          axes: "model",
        },
        aperture: params.tube,
        length: difference(frontX, lipX),
      },
      {
        id: "mouthpiece",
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
