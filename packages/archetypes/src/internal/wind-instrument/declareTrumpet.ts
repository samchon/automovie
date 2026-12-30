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
import type { IWindBuild } from "./IWindBuild";
import { bentTube } from "./bentTube";
import { flareBell } from "./flareBell";

type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

/** Lays a bent tube in the upright plane: its `+X` up, its `+Z` forward. */
const UPRIGHT = { z: 90 } as const;

/**
 * A trumpet along `+Z` standing on its valve caps, its bell at that end, three
 * piston valves that press down and the mouthpiece at `-Z`. The lead pipe runs
 * on the player's right (`-X`) of the valves, forward and back into the third;
 * the first leads back round into the bell on the left. The bend at the front of
 * the lead pipe draws out on its two legs, which tunes the trumpet.
 */
export function declareTrumpet(
  params: AutoMovieArchetypeWindInstrument.IParams,
  build: IWindBuild.ITrumpet,
  colors: AutoMovieArchetypeWindInstrument.IColors["trumpet"],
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

  const { bore, mouthpiece, hook, valve } = build;
  const cap = scaled(valve.cap.length, valveDiameter);
  const casingTop = sum(cap, valveHeight);
  const middle = sum(cap, scaled(0.5, valveHeight));
  const bend = scaled(build.bend, tubeDiameter);
  const upper = sum(middle, bend);
  const lower = difference(middle, bend);
  const side = scaled(0.5, sum(valveDiameter, tubeDiameter));
  const right = scaled(-1, side);
  const tube = scaled(0.5, tubeDiameter);

  const hookEdge = sum<never>(sum<never>(0.5, hook.radius), hook.wire);
  const front = scaled(0.5, length);
  const back = scaled(-0.5, length);
  const pipeStart = sum(back, scaled(mouthpiece.length, tubeDiameter));
  const tuningZ = difference(front, scaled(build.slide, bellLength));
  const draught = scaled(build.draw, tubeDiameter);
  const slideLegs = [
    { id: "tuningLegUpper", y: upper },
    { id: "tuningLegLower", y: lower },
  ] as const;
  const rearZ = scaled(scaled<never>(-1, build.rear), length);
  const bellZ = difference(front, bellLength);

  const valves = [
    { id: "valve1", z: scaled(-1, valveSpacing) },
    { id: "valve2", z: 0 },
    { id: "valve3", z: valveSpacing },
  ] as const;
  /** A bend from an upper run round into the lower one. */
  const halfTurn = (
    id: string,
    from: Parameters<typeof bentTube<Dimension>>[0]["from"],
    ahead: 1 | -1,
  ) =>
    bentTube<Dimension>({
      id,
      from,
      middle: { x: 0, y: -1, z: 0 },
      side: { x: ahead, y: 0, z: 0 },
      radius: bend,
      turn: 180,
      tube,
      bore,
      color: colors.body,
    });
  const tuningSlide = halfTurn(
    "tuningSlide",
    { x: right, y: upper, z: tuningZ },
    1,
  );
  const bellBow = halfTurn("bellBow", { x: side, y: upper, z: rearZ }, -1);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "trumpet",
    name: "trumpet",
    draw,
    stands: true,
    parts: [
      roundPart(
        "leadPipe",
        tube,
        difference(tuningZ, pipeStart),
        colors.body,
        scaled(scaled<never>(0.5, bore), tubeDiameter),
      ),
      tuningSlide.part,
      // The legs of the slide lie in both runs until it is drawn.
      ...slideLegs.map(({ id, y }) =>
        rodPart<Dimension>(
          id,
          scaled(scaled<never>(0.5, bore), tubeDiameter),
          { x: right, y, z: difference(tuningZ, draught) },
          { x: right, y, z: tuningZ },
          colors.body,
          false,
        ),
      ),
      // The two runs that end beside a valve are solid, so no open end shows.
      rodPart(
        "leadReturn",
        tube,
        { x: right, y: lower, z: tuningZ },
        { x: right, y: lower, z: valveSpacing },
        colors.body,
        false,
      ),
      rodPart(
        "bellFeed",
        tube,
        { x: side, y: lower, z: scaled(-1, valveSpacing) },
        { x: side, y: lower, z: rearZ },
        colors.body,
        false,
      ),
      bellBow.part,
      roundPart(
        "bellTail",
        tube,
        difference(bellZ, rearZ),
        colors.body,
        scaled(scaled<never>(0.5, bore), tubeDiameter),
      ),
      flareBell({
        flare: build.bell,
        foot: tubeDiameter,
        rim: bellDiameter,
        length: bellLength,
        bore,
        color: colors.bell,
      }),
      {
        id: "mouthpiece",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: scaled(scaled<never>(0.5, mouthpiece.shank), tubeDiameter) },
            {
              y: scaled(scaled<never>(mouthpiece.narrows, mouthpiece.length), tubeDiameter),
              outer: scaled(scaled<never>(0.5, mouthpiece.throat), tubeDiameter),
            },
            {
              y: scaled(scaled<never>(mouthpiece.opens, mouthpiece.length), tubeDiameter),
              outer: scaled(scaled<never>(0.5, mouthpiece.back), tubeDiameter),
            },
            {
              y: scaled(mouthpiece.length, tubeDiameter),
              outer: scaled(scaled<never>(0.5, mouthpiece.rim), tubeDiameter),
              inner: scaled(scaled<never>(0.5, mouthpiece.cup), tubeDiameter),
            },
          ],
        },
        color: colors.mouthpiece,
      },
      {
        id: "fingerHook",
        shape: {
          type: "torus",
          radius: scaled(hook.radius, tubeDiameter),
          tube: scaled(hook.wire, tubeDiameter),
          arc: { from: 0, to: hook.arc },
          round: true,
        },
        color: colors.body,
      },
      ...valves.flatMap(({ id }) => [
        roundPart<Dimension>(
          `${id}Casing`,
          scaled(0.5, valveDiameter),
          valveHeight,
          colors.body,
          scaled(scaled<never>(0.5, valve.bore), valveDiameter),
        ),
        roundPart<Dimension>(
          `${id}BottomCap`,
          scaled(scaled<never>(0.5, valve.cap.width), valveDiameter),
          cap,
          colors.body,
        ),
        roundPart<Dimension>(
          `${id}TopCap`,
          scaled(scaled<never>(0.5, valve.cap.width), valveDiameter),
          cap,
          colors.body,
          scaled(scaled<never>(0.5, valve.cap.bore), valveDiameter),
        ),
        roundPart<Dimension>(
          `${id}Piston`,
          scaled(scaled<never>(0.5, valve.piston), valveDiameter),
          difference(valveHeight, valveTravel),
          colors.piston,
        ),
        roundPart<Dimension>(
          `${id}Stem`,
          scaled(scaled<never>(0.5, valve.stem), valveDiameter),
          sum(cap, valveTravel),
          colors.piston,
        ),
        roundPart<Dimension>(
          `${id}Button`,
          scaled(scaled<never>(0.5, valve.button.width), valveDiameter),
          scaled(valve.button.height, valveDiameter),
          colors.button,
        ),
      ]),
    ],
    connections: [
      placeAt("leadPipe", { x: right, y: upper, z: pipeStart }, undefined, { x: 90 }),
      placeAt("bellTail", { x: side, y: upper, z: rearZ }, undefined, { x: 90 }),
      tuningSlide.connection,
      bellBow.connection,
      placeAt("bell", { x: side, y: upper, z: bellZ }, undefined, { x: 90 }),
      placeAt("mouthpiece", { x: right, y: upper, z: pipeStart }, undefined, {
        x: -90,
      }),
      placeAt(
        "fingerHook",
        {
          x: right,
          y: sum(upper, scaled(hook.above, tubeDiameter)),
          z: scaled(hook.ahead, valveSpacing),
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
      // The slide keeps clear of the bell however far it is drawn.
      { type: "apart", things: ["tuningSlide"], from: ["bell"] },
    ],
    fits: [
      { parts: ["leadReturn", "tuningLegLower"], depth: scaled(scaled<never>(0.5, bore), tubeDiameter) },
      {
        enabled: { operator: ">", left: hookEdge, right: hook.above },
        parts: ["leadPipe", "fingerHook"],
        depth: scaled(difference<never>(hookEdge, hook.above), tubeDiameter),
      },
    ],
    joints: [
      ...valves.map(({ id }) => ({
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
      {
        id: "tuningSlide",
        kind: "slider",
        at: {
          part: "tuningSlide",
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: draught,
        carries: ["tuningSlide", ...slideLegs.map(({ id }) => id)],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "mouthpiece",
        at: {
          part: "mouthpiece",
          axes: "model",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
      {
        id: "leftGrip",
        symmetry: "none",
        at: {
          part: "valve2Casing",
          align: { y: "center" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: sum(valveDiameter, scaled(2, tubeDiameter)),
        length: valveHeight,
      },
      {
        id: "rightGrip",
        at: {
          part: "valve2Button",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "valve2",
        width: scaled(valve.button.width, valveDiameter),
        depth: sum(scaled(2, valveSpacing), scaled(valve.button.width, valveDiameter)),
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}
