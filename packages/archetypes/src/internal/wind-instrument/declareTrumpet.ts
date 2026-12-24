import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

const BRASS = "#c8a24a";
const SILVER = "#e8e9ec";

/** Lays a bent tube in the upright plane: its `+X` up, its `+Z` forward. */
const UPRIGHT = { z: 90 } as const;

/**
 * A trumpet along `+Z` standing on its valve caps, its bell at that end, three
 * piston valves that press down and the mouthpiece at `-Z`. The lead pipe runs
 * on the player's right (`-X`) of the valves, forward and back into the third;
 * the first leads back round into the bell on the left.
 */
export function declareTrumpet(
  params: AutoMovieArchetypeWindInstrument.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeWindInstrument.Affordance,
  Dimension
> {
  const length = quantity<Dimension>("length");
  const tubeDiameter = quantity<Dimension>("tubeDiameter");
  const bellDiameter = quantity<Dimension>("bellDiameter");
  const bellLength = quantity<Dimension>("bellLength");
  const valveDiameter = quantity<Dimension>("valveDiameter");
  const valveHeight = quantity<Dimension>("valveHeight");
  const valveSpacing = quantity<Dimension>("valveSpacing");
  const valveTravel = quantity<Dimension>("valveTravel");

  const cap = scaled(0.1, valveDiameter);
  const casingTop = sum(cap, valveHeight);
  const middle = sum(cap, scaled(0.5, valveHeight));
  const bend = scaled(2, tubeDiameter);
  const upper = sum(middle, bend);
  const lower = difference(middle, bend);
  const side = scaled(0.5, sum(valveDiameter, tubeDiameter));
  const right = scaled(-1, side);
  const tube = scaled(0.5, tubeDiameter);

  const front = scaled(0.5, length);
  const back = scaled(-0.5, length);
  const pipeStart = sum(back, scaled(5, tubeDiameter));
  const tuningZ = difference(front, scaled(0.6, bellLength));
  const rearZ = scaled(-0.2, length);
  const bellZ = difference(front, bellLength);

  const valves = [
    { id: "valve1", z: scaled(-1, valveSpacing) },
    { id: "valve2", z: 0 },
    { id: "valve3", z: valveSpacing },
  ] as const;
  const halfTurn = (id: string, from: number) => ({
    id,
    shape: {
      type: "torus" as const,
      radius: bend,
      tube,
      arc: { from, to: from + 180 },
      round: true,
    },
    color: BRASS,
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trumpet",
    name: "trumpet",
    draw,
    stands: true,
    parts: [
      rodPart(
        "leadPipe",
        tube,
        { x: right, y: upper, z: pipeStart },
        { x: right, y: upper, z: tuningZ },
        BRASS,
        false,
      ),
      halfTurn("tuningSlide", 0),
      rodPart(
        "leadReturn",
        tube,
        { x: right, y: lower, z: tuningZ },
        { x: right, y: lower, z: valveSpacing },
        BRASS,
        false,
      ),
      rodPart(
        "bellFeed",
        tube,
        { x: side, y: lower, z: scaled(-1, valveSpacing) },
        { x: side, y: lower, z: rearZ },
        BRASS,
        false,
      ),
      halfTurn("bellBow", 180),
      rodPart(
        "bellTail",
        tube,
        { x: side, y: upper, z: rearZ },
        { x: side, y: upper, z: bellZ },
        BRASS,
        false,
      ),
      {
        id: "bell",
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: scaled(0.5, tubeDiameter),
              inner: scaled(0.42, tubeDiameter),
            },
            {
              y: scaled(0.3, bellLength),
              outer: scaled(0.6, tubeDiameter),
              inner: scaled(0.52, tubeDiameter),
            },
            {
              y: scaled(0.6, bellLength),
              outer: scaled(0.13, bellDiameter),
              inner: scaled(0.12, bellDiameter),
            },
            {
              y: scaled(0.85, bellLength),
              outer: scaled(0.24, bellDiameter),
              inner: scaled(0.23, bellDiameter),
            },
            {
              y: scaled(0.96, bellLength),
              outer: scaled(0.38, bellDiameter),
              inner: scaled(0.37, bellDiameter),
            },
            {
              y: bellLength,
              outer: scaled(0.5, bellDiameter),
              inner: scaled(0.49, bellDiameter),
            },
          ],
        },
        color: "#d7b566",
      },
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(0.6, tubeDiameter) },
            { y: scaled(3, tubeDiameter), outer: scaled(0.45, tubeDiameter) },
            { y: scaled(4.2, tubeDiameter), outer: scaled(1.1, tubeDiameter) },
            {
              y: scaled(5, tubeDiameter),
              outer: scaled(1.15, tubeDiameter),
              inner: scaled(0.7, tubeDiameter),
            },
          ],
        },
        color: SILVER,
      },
      {
        id: "fingerHook",
        shape: {
          type: "torus",
          radius: scaled(0.8, tubeDiameter),
          tube: scaled(0.15, tubeDiameter),
          arc: { from: 0, to: 270 },
          round: true,
        },
        color: BRASS,
      },
      ...valves.flatMap(({ id }) => [
        roundPart<Dimension>(
          `${id}Casing`,
          scaled(0.5, valveDiameter),
          valveHeight,
          BRASS,
          scaled(0.42, valveDiameter),
        ),
        roundPart<Dimension>(
          `${id}BottomCap`,
          scaled(0.52, valveDiameter),
          cap,
          BRASS,
        ),
        roundPart<Dimension>(
          `${id}TopCap`,
          scaled(0.52, valveDiameter),
          cap,
          BRASS,
          scaled(0.2, valveDiameter),
        ),
        roundPart<Dimension>(
          `${id}Piston`,
          scaled(0.4, valveDiameter),
          difference(valveHeight, valveTravel),
          SILVER,
        ),
        roundPart<Dimension>(
          `${id}Stem`,
          scaled(0.15, valveDiameter),
          sum(cap, valveTravel),
          SILVER,
        ),
        roundPart<Dimension>(
          `${id}Button`,
          scaled(0.45, valveDiameter),
          scaled(0.2, valveDiameter),
          "#f1efe8",
        ),
      ]),
    ],
    connections: [
      placeAt(
        "tuningSlide",
        { x: right, y: middle, z: tuningZ },
        undefined,
        UPRIGHT,
      ),
      placeAt("bellBow", { x: side, y: middle, z: rearZ }, undefined, UPRIGHT),
      placeAt("bell", { x: side, y: upper, z: bellZ }, undefined, { x: 90 }),
      placeAt("mouthpiece", { x: right, y: upper, z: pipeStart }, undefined, {
        x: -90,
      }),
      placeAt(
        "fingerHook",
        {
          x: right,
          y: sum(upper, scaled(1.4, tubeDiameter)),
          z: scaled(2, valveSpacing),
        },
        undefined,
        UPRIGHT,
      ),
      ...valves.flatMap(({ id, z }) => [
        placeAt<Dimension>(`${id}BottomCap`, { z }),
        placeAt<Dimension>(`${id}Casing`, { y: cap, z }),
        placeAt<Dimension>(`${id}TopCap`, { y: casingTop, z }),
        placeAt<Dimension>(`${id}Piston`, { y: sum(cap, valveTravel), z }),
        placeAt<Dimension>(`${id}Stem`, { y: casingTop, z }),
        placeAt<Dimension>(`${id}Button`, {
          y: sum(casingTop, sum(cap, valveTravel)),
          z,
        }),
      ]),
    ],
    relations: [
      {
        type: "apart",
        things: valves.flatMap(({ id }) => [`${id}TopCap`, `${id}BottomCap`]),
        from: valves.flatMap(({ id }) => [`${id}TopCap`, `${id}BottomCap`]),
      },
      // Room to draw the slide out for tuning.
      { type: "apart", things: ["tuningSlide"], from: ["bell"], distance: 0.001 },
    ],
    joints: valves.map(({ id }) => ({
      id,
      kind: "slider" as const,
      at: {
        part: `${id}Button`,
        align: { y: "max" as const },
        facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
      },
      travel: valveTravel,
      carries: [`${id}Piston`, `${id}Stem`, `${id}Button`],
      rides: null,
    })),
    sites: touching([
      {
        id: "mouthpiece",
        kind: "socket",
        direction: "along",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "leftGrip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "valve2Casing",
          align: { y: "center" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        grip: "power",
        aperture: sum(valveDiameter, scaled(2, tubeDiameter)),
        length: valveHeight,
      },
      {
        id: "rightGrip",
        kind: "surface",
        direction: "normal",
        at: {
          part: "valve2Button",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "valve2",
        width: scaled(0.9, valveDiameter),
        depth: sum(scaled(2, valveSpacing), scaled(0.9, valveDiameter)),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
