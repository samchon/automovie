import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import { AutoMovieArchetypeSketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeBicycle } from "../../models/vehicles/land/AutoMovieArchetypeBicycle";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";
import { APPARATUS_DRESSES } from "../detail-forms/APPARATUS_DRESSES";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { dressModel } from "../detail-forms/dressModel";
import { ringForm } from "../detail-forms/ringForm";
import { CRANK_OFFSETS } from "../part-templates/CRANK_OFFSETS";
import { geared } from "../rig-ties/geared";
import { AXLE } from "./AXLE";
import { BICYCLE_BUILD } from "./BICYCLE_BUILD";
import { BICYCLE_COLORS } from "./BICYCLE_COLORS";
import type { IBarRow } from "./IBarRow";
import { UPRIGHT } from "./UPRIGHT";
import { declareBars } from "./declareBars";
import { declareBicycleChain } from "./declareBicycleChain";
import { declareSpokedWheel } from "./declareSpokedWheel";
import { drawBicycle } from "./drawBicycle";

type Dimension = AutoMovieArchetypeBicycle.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;
type Bar = IAutoMovieModelDeclaration.IBind<IBarRow, Dimension>;

const SIDES = [
  { side: "left", sign: 1, pedal: "leftPedal", inner: "min" },
  { side: "right", sign: -1, pedal: "rightPedal", inner: "max" },
] as const;

/**
 * Two spoked wheels, one between a diamond frame's stays and one in a fork that
 * turns in its head tube, a saddle, handlebars and a crank that drives the rear
 * wheel by a chain. The wheel is never behind the crank in the gear that the
 * channel `gear` selects, and runs on freely when the crank stands.
 */
export function createBicycleArchetype(
  { detail, ...params }: AutoMovieArchetypeBicycle.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBicycle.Affordance,
  AutoMovieArchetypeBicycle.Dimension
> {
  const radius: Value = scaled(0.5, quantity<Dimension>("wheelDiameter"));
  const headAngle = quantity<Dimension>("headAngle");
  const crank = quantity<Dimension>("crank");
  const bottomBracket = quantity<Dimension>("bottomBracket");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const saddleWidth = quantity<Dimension>("saddleWidth");
  const saddleLength = quantity<Dimension>("saddleLength");
  const pedalWidth = quantity<Dimension>("pedalWidth");
  const pedalDepth = quantity<Dimension>("pedalDepth");
  const stance = quantity<Dimension>("stance");
  const handlebar = quantity<Dimension>("handlebarWidth");
  const tube: Value = scaled(0.5, quantity<Dimension>("frameTube"));
  const stay: Value = scaled(0.5, quantity<Dimension>("stayTube"));
  const lock = quantity<Dimension>("steeringLock");
  const colors = { ...BICYCLE_COLORS, ...params.colors };
  const build = { ...BICYCLE_BUILD, ...params.build };
  const { saddle, tubes } = build;
  const metal = { color: colors.metal, density: MATERIAL_DENSITIES.aluminium };
  const framed = {
    color: colors.frame,
    density: MATERIAL_DENSITIES.steel,
    hollow: quantity<Dimension>("frameWall"),
  };
  // The clear way beside a tyre, and a stay's middle as it passes one.
  const clear: Value = sum(
    scaled(0.5, quantity<Dimension>("tyreWidth")),
    quantity<Dimension>("tyreGap"),
  );
  const beside: Value = sum(clear, stay);
  // The turn that lays the stem back below the horizontal, degrees: its rise is
  // `90 + build.stemRise - headAngle` above it.
  const stemTurn: Value = difference(headAngle, sum<Dimension>(90, build.stemRise));
  // The seat tube's and the steering axis's lean from upright, degrees.
  const lean: Value = difference(quantity<Dimension>("seatAngle"), 90);
  const raked = { x: difference(headAngle, 90) };
  const arm: Value = difference(scaled(0.5, stance), scaled<Dimension>(0.5, build.crank));

  const bracket: Anchor = { part: null, offset: { y: bottomBracket } };
  const seat: Anchor = {
    ...bracket,
    turn: { x: lean },
    reach: { y: quantity<Dimension>("seatTube") },
  };
  const bars: Anchor = {
    part: "saddle",
    align: { y: "max", z: "max" },
    offset: { z: quantity<Dimension>("reach") },
  };
  // The stem's rear end, on the steering axis.
  const steerer: Anchor = {
    ...bars,
    turn: { x: stemTurn },
    reach: { z: scaled(-1, quantity<Dimension>("stem")) },
  };
  // A place so far down the steering axis from there.
  const down = (y: Value): Anchor => ({
    part: "stem",
    align: { y: "min" },
    axes: "model",
    turn: raked,
    reach: { y: scaled(-1, y) },
  });
  // A place on the axis so far up from the front axle, and so far to its side.
  const up = (y: Value, x: Value = 0): Anchor => ({
    part: "axle-front",
    axes: "model",
    offset: { x },
    turn: raked,
    reach: { y, z: scaled(-1, quantity<Dimension>("forkOffset")) },
  });
  const crown: Value = sum(sum(radius, quantity<Dimension>("tyreGap")), stay);

  const wheels = (
    [
      {
        end: "rear",
        spin: "rearSpin",
        hub: "rearHub",
        // Back at the axle's height until the stay's length from the bracket.
        cast: {
          from: { part: null, offset: { y: radius } },
          toward: { x: 0, y: 0, z: -1 },
          stop: { distance: quantity<Dimension>("chainstay"), from: bracket },
        },
      },
      {
        end: "front",
        spin: "frontSpin",
        hub: "frontHub",
        // Down beside the steering axis, the fork's offset ahead, to the axle's height.
        cast: {
          from: {
            part: "stem",
            align: { y: "min" },
            axes: "model",
            turn: { x: sum(headAngle, 90) },
            reach: { z: scaled(-1, quantity<Dimension>("forkOffset")) },
          },
          stop: { plane: { part: null, offset: { y: radius } } },
        },
      },
    ] as const
  ).map(({ end, spin, hub, cast }) => {
    // The middle of what holds the axle, outside its hub.
    const out: Value = sum(scaled(0.5, quantity<Dimension>(hub)), stay);
    const at = (sign: number): Anchor => ({
      part: null,
      cast,
      offset: { x: scaled(sign, sum(out, stay)) },
    });
    return {
      spin,
      out,
      end,
      axle: {
        id: `axle-${end}`,
        ...metal,
        radius: scaled<Dimension>(0.5, build.axle),
        from: at(-1),
        to: at(1),
      } satisfies Bar,
      wheel: declareSpokedWheel<Dimension>({
        id: `wheel-${end}`,
        at: { part: `axle-${end}`, ...AXLE },
        radius,
        build: {
          width: quantity<Dimension>("tyreWidth"),
          tyre: quantity<Dimension>("tyreDepth"),
          rim: quantity<Dimension>("wheelRim"),
          hub: scaled(0.5, quantity<Dimension>("hubDiameter")),
          hubLength: quantity<Dimension>(hub),
          axle: scaled<Dimension>(0.5, build.axle),
          spoke: scaled(0.5, quantity<Dimension>("spokeDiameter")),
          spokes: params.spokes ?? 28,
        },
        finish: {
          tyre: {
            color: colors.tyres,
            density: MATERIAL_DENSITIES.rubber,
            surface: "rubber",
          },
          rim: metal,
          spoke: { color: colors.spokes, density: MATERIAL_DENSITIES.steel },
        },
      }),
    };
  });
  const [rear, front] = wheels as [(typeof wheels)[number], (typeof wheels)[number]];
  const chain = declareBicycleChain(params.gears[0], colors.chain, build.chain);

  const bar = (
    id: string,
    size: Value,
    from: Anchor,
    to: Anchor,
    finish: Pick<Bar, "color" | "density" | "hollow"> = framed,
  ): Bar => ({ id, radius: size, from, to, ...finish });
  const across = (part: string | null, x: Value): Anchor =>
    part === null
      ? { part: null, offset: { x, y: bottomBracket } }
      : { part, axes: "model", offset: { x } };
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeBicycle.Affordance, Dimension> = {
    id: params.id ?? "bicycle",
    type: "model",
    location: params.location,
    name: "bicycle",
    draw: drawBicycle(params, build, seed),
    parts: [
      ...wheels.flatMap(({ wheel }) => wheel.parts),
      ...declareBars<Dimension>([
        rear.axle,
        front.axle,
        // The frame.
        bar("bottom-bracket", scaled(tubes.bracket, tube),
          across(null, scaled(-1, sum(beside, stay))), across(null, sum(beside, stay))),
        bar("seat-tube", tube, bracket, seat),
      ]),
      {
        id: "seat-post",
        ...metal,
        shape: {
          type: "strut",
          radius: stay,
          from: seat,
          to: { part: "saddle", align: { y: "min" } },
          rim: "to",
        },
      },
      ...declareBars<Dimension>([
        bar("head-tube", scaled(tubes.head, tube), up(sum(crown, scaled(2, scaled(tubes.foot, stay)))), down(scaled(tubes.neck, tube))),
        // High enough on the head tube to pass over the front tyre.
        bar("down-tube", tube, bracket, {
          part: "head-tube", align: { y: "min" }, offset: { y: scaled(tubes.down, tube) },
        }),
        bar("top-tube", tube, seat, { part: "head-tube", align: { y: { share: tubes.top } } }),
        ...SIDES.flatMap(({ side, sign }): Bar[] => [
          // Closer together at the bracket, where the chainring passes outside.
          bar(`chain-stay-${side}`, stay,
            across(null, scaled(sign, scaled(tubes.stays, clear))), across("axle-rear", scaled(sign, rear.out))),
          bar(`seat-stay-${side}`, stay,
            { ...bracket, offset: { x: scaled(sign, clear), y: bottomBracket },
              turn: { x: lean }, reach: { y: quantity<Dimension>("seatTube") } },
            across("axle-rear", scaled(sign, rear.out))),
          bar(`fork-${side}`, stay,
            across("axle-front", scaled(sign, front.out)), up(crown, scaled(sign, beside))),
        ]),
        // What turns with the fork.
        bar("fork-crown", stay, up(crown, scaled(-1, beside)), up(crown, beside)),
        bar("steerer", scaled(tubes.steerer, tube), up(crown), steerer),
        bar("stem", stay, steerer, bars, metal),
        bar("handlebar", scaled(0.5, gripDiameter),
          { part: "stem", align: { y: "max" }, axes: "model", offset: { x: scaled(-0.5, handlebar) } },
          { part: "stem", align: { y: "max" }, axes: "model", offset: { x: scaled(0.5, handlebar) } },
          { ...metal, color: colors.handlebar, hollow: quantity<Dimension>("frameWall") }),
        // What turns with the crank.
        bar("spindle", build.axle, across(null, scaled(-1, arm)), across(null, arm), metal),
        ...SIDES.map(({ side, sign }) =>
          bar(`crank-${side}`, scaled<Dimension>(0.5, build.crank), across(null, scaled(sign, arm)),
            { part: null, offset: { x: scaled(sign, arm), y: sum(bottomBracket, scaled(sign, crank)) } },
            metal),
        ),
      ]),
      ...chain.parts,
      {
        // Wide under the sitting bones, narrow between the thighs.
        id: "saddle",
        color: colors.saddle,
        density: MATERIAL_DENSITIES.foamRubber,
        shape: {
          type: "convex",
          points: [scaled<Dimension>(-0.5, saddle.thick), scaled<Dimension>(0.5, saddle.thick)].flatMap((y) =>
            ([[0.5, -0.5], [0.5, difference<Dimension>(saddle.wide, 0.5)], [scaled<Dimension>(0.5, saddle.nose), 0.5]] as const).flatMap((
              [x, z],
            ) =>
              [-1, 1].map((sign) => ({
                x: { operator: "*" as const, left: scaled<Dimension>(sign, x), right: saddleWidth }, y,
                z: { operator: "*" as const, left: z, right: saddleLength },
              })),
            ),
          ),
        },
      },
      ...SIDES.map(({ side }) => ({
        id: `pedal-${side}`,
        color: colors.pedals,
        density: MATERIAL_DENSITIES.nylon,
        shape: { type: "box" as const, width: pedalWidth, height: build.pedal, depth: pedalDepth },
      })),
    ],
    repeats: [...wheels.flatMap(({ wheel }) => wheel.repeats), ...chain.repeats],
    // The tubes of the frame are brazed into each other's axes, and so are those of the fork.
    fits: [
      ...wheels.flatMap(({ wheel }) => wheel.fits),
      ...chain.fits,
      {
        parts: [
          "bottom-bracket", "seat-tube", "seat-post", "head-tube", "down-tube", "top-tube", "steerer", "axle-rear",
          "spindle", ...SIDES.flatMap(({ side }) => [`chain-stay-${side}`, `seat-stay-${side}`]),
        ],
        depth: larger(scaled(tubes.bracket, tube), scaled(tubes.head, tube)),
      },
      { parts: ["axle-front", "fork-left", "fork-right", "fork-crown", "steerer", "stem"], depth: stay },
      { parts: ["stem", "handlebar"], depth: scaled(0.5, gripDiameter) },
      { parts: ["spindle", "crank-left", "crank-right"], depth: larger(build.axle, scaled<Dimension>(0.5, build.crank)) },
      ...(chain.driving.length === 0 ? [] : [{ parts: ["spindle", "chainring-arm"], depth: build.axle }]),
    ],
    connections: [
      {
        parent: {
          ...bracket,
          turn: { x: lean },
          reach: { y: quantity<Dimension>("saddleHeight") },
        },
        child: { part: "saddle", align: { y: "max" }, turn: { x: lean } },
      },
      ...wheels.flatMap(({ wheel }) => wheel.connections),
      ...chain.connections,
      ...SIDES.map(({ side, sign, inner }) => ({
        parent: {
          part: `crank-${side}`,
          align: { y: "max" as const },
          offset: { x: scaled<Dimension>(scaled<never>(0.5, sign), build.crank) },
          ...UPRIGHT,
        },
        child: { part: `pedal-${side}`, align: { x: inner, y: "max" as const } },
      })),
    ],
    joints: touching([
      {
        // The fork, in the frame's head tube.
        id: "steering",
        kind: "hinge",
        at: down(0),
        travel: lock,
        reverse: lock,
        carries: [
          "axle-front", "fork-left", "fork-right", "fork-crown", "steerer", "stem", "handlebar",
        ],
        rides: null,
      },
      {
        id: "frontSpin",
        kind: "hinge",
        at: { part: "axle-front", ...AXLE },
        travel: 360,
        rollingRadius: radius,
        carries: front.wheel.moving,
        rides: "steering",
      },
      {
        id: "rearSpin",
        kind: "hinge",
        at: { part: "axle-rear", ...AXLE },
        travel: 360,
        rollingRadius: radius,
        carries: [...rear.wheel.moving, ...chain.driven],
        rides: null,
      },
      {
        id: "crank",
        kind: "hinge",
        label: "crank",
        endless: true,
        at: {
          part: null,
          offset: { x: scaled(0.5, stance), y: bottomBracket },
          ...AXLE,
        },
        radius: crank,
        carries: ["crank-left", "crank-right", "spindle", ...chain.driving],
        rides: null,
      },
      ...SIDES.map(({ side }) => ({
        id: `${side}Spindle` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: { part: `pedal-${side}`, align: { y: "max" as const }, ...AXLE },
        rides: "crank" as const,
        carries: [`pedal-${side}`],
      })),
    ]),
    sites: touching([
      sitting({
        id: "seat",
        at: { part: "saddle", align: { y: "max", z: "max" } },
        depth: saddleLength,
        width: saddleWidth,
        // The rider's feet rest on the two pedals the crank carries.
      }),
      ...SIDES.map(({ side, pedal }) => ({
        id: pedal,
        at: { part: `pedal-${side}`, align: { y: "max" as const } },
        width: pedalWidth,
        depth: pedalDepth,
      })),
      ...(
        [
          ["leftGrip", 1, "max"],
          ["rightGrip", -1, "min"],
        ] as const
      ).map(([grip, sign, end]) => ({
        id: grip,
        symmetry: "round" as const,
        at: {
          part: "handlebar",
          align: { y: end },
          offset: { x: scaled<Dimension>(scaled<never>(-0.5, sign), build.grip) },
          ...UPRIGHT,
        },
        aperture: gripDiameter,
        length: build.grip,
      })),
    ]),
    relations: [
      { type: "above", things: ["pedal-left", "pedal-right"] },
      {
        type: "apart",
        things: ["wheel-front"],
        from: ["down-tube", "fork-left", "fork-right", "fork-crown"],
      },
      {
        type: "apart",
        things: ["wheel-rear"],
        from: [
          "seat-tube", "chain-stay-left", "chain-stay-right", "seat-stay-left", "seat-stay-right",
        ],
      },
      ...(chain.driving.length === 0
        ? []
        : [{ type: "apart" as const, things: ["chainring"], from: ["chain-stay-right"] }]),
    ],
    rig: {
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
        ["leftPedal", "rightPedal"],
        ["leftSpindle", "rightSpindle"],
      ], "x", [{ of: "steering" }], CRANK_OFFSETS),
      // The places of `gears`, counted from 0. A single gear needs no choice.
      ...(params.gears.length < 2
        ? {}
        : {
            channels: [
              {
                id: "gear",
                unit: "1" as const,
                range: { least: 0, most: difference<never>(params.gears.length, 1) },
                rest: 0,
              },
            ],
          }),
      couplings: [
        // Each pedal stays level as the crank turns.
        ...SIDES.map(({ side }) => geared<Dimension>(`${side}Spindle`, "crank", -1)),
        ...params.gears.map(({ chainring, sprocket }, gear) => ({
        type: "table" as const,
        id: `freewheel${gear}`,
        leader: { of: "crank" },
        follower: { of: "rearSpin" },
        rows: [
          { leader: 0, follower: 0 },
          { leader: 360, follower: { operator: "/" as const, left: scaled<Dimension>(360, chainring), right: sprocket } },
        ],
        repeats: true as const,
        at: "engaged" as const,
        oneWay: { toward: "greater" as const },
        ...(params.gears.length < 2
          ? {}
          : {
              while: [
                { coordinate: { of: "gear" }, range: { least: gear, most: gear } },
              ],
            }),
        })),
      ],
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
      rests: "rubber",
    },
  };
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  if (detail !== "high") return model;
  // The padded crown rolls down at the flanks and narrows through the waist.
  const seatSection = (at: Value, breadth: Value) => {
    const half: Value = { operator: "*", left: scaled<Dimension>(0.5, breadth), right: saddleWidth };
    const crown: Value = scaled<Dimension>(0.5, saddle.thick);
    // Keep the underside on the seat post and the crown under the seat site.
    const bottom: Value = scaled<Dimension>(-1, crown);
    // Equal chords above and below give a vertical tangent at each width extremum.
    return AutoMovieArchetypeSketch.section<Dimension>({ operator: "*", left: at, right: saddleLength }, [
      { point: [bottom, 0] },
      { point: [0, scaled(-1, half)] },
      { point: [crown, 0] },
      { point: [0, half] },
    ]);
  };
  // Keep the full width over the support. Changing the width by 1:4:1 over
  // equal thirds gives the natural cubic zero slope and curvature at both
  // ends of the taper, so it joins the support without overshooting.
  const shoulder: Value = difference<Dimension>(saddle.wide, 0.5);
  const third: Value = { operator: "/", left: difference<Dimension>(1, saddle.wide), right: 3 };
  const sixth: Value = { operator: "/", left: difference<Dimension>(1, saddle.nose), right: 6 };
  const sections: AutoMovieArchetypeSketch.ISection<Dimension>[] = [seatSection(-0.5, 1)];
  if (saddle.wide !== 0) sections.push(seatSection(shoulder, 1));
  // Coincident ends of different widths still reach the loft checker.
  if (saddle.wide !== 1 || saddle.nose !== 1) sections.push(
    seatSection(sum<Dimension>(shoulder, third), difference<Dimension>(1, sixth)),
    seatSection(difference<Dimension>(0.5, third), sum<Dimension>(saddle.nose, sixth)),
    seatSection(0.5, saddle.nose),
  );
  const form = AutoMovieArchetypeSketch.loft(sections, {
    type: "straight",
    origin: { x: 0, y: 0, z: 0 },
    u: { x: 0, y: 1, z: 0 },
    v: { x: 1, y: 0, z: 0 },
  });
  return dressModel(model, detail, [
    // A rounded shoulder and two water channels along the tread. The
    // beads meet the rim at the physical bore, across its whole width.
    [/^wheel-(front|rear)$/, ringForm([
      [0, 0], [0.48, 0], [0.75, 0.06], [0.92, 0.18], [1, 0.31], [1, 0.36],
      [0.93, 0.38], [1, 0.4], [1, 0.6], [0.93, 0.62], [1, 0.64], [1, 0.69],
      [0.92, 0.82], [0.75, 0.94], [0.48, 1], [0, 1],
    ])],
    [/^wheel-(front|rear)-rim$/, ROUND_DRESSES.easedRing],
    [/^wheel-(front|rear)-hub$/, ROUND_DRESSES.ring],
    [/^handlebar$/, APPARATUS_DRESSES.twoGrips],
    [/^pedal-(left|right)$/, APPARATUS_DRESSES.treadY],
  ], () => [{ part: "saddle", form }]);
}
