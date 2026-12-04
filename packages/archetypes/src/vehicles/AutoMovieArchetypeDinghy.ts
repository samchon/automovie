import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeBuilder } from "../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";
import { AutoMovieArchetypeDinghyData } from "../internal/watercraft-geometry/AutoMovieArchetypeDinghyData";

/** The canonical producer and authoring contract for a sailing dinghy. */
export namespace AutoMovieArchetypeDinghy {
  /**
   * Build a two-person sailing dinghy with an open footwell.
   *
   * The bow points along local `+Z` and the waterline is `Y = 0`. `helmDeck`
   * lies aft of `crewDeck`. `boom` moves the sail and its `clew`. The sheet
   * runs via `sheetBlock` to the `mainSheet` hand site, which rides the sheet
   * swing and lift. `rudder` moves the blade and tiller, and the `tiller` hand
   * site rides the extension's swing and lift.
   *
   * The hull envelope and mainsail area use Feva Mk2 figures. The sections,
   * spars, and rig mass include staging estimates.
   *
   * @param params Optional scene ID and fixed figures in metres or kilograms.
   * @param seed Optional seed for the factory. The dimension bands are fixed.
   * @returns The hull with its standing surfaces and articulated controls.
   * @throws {AutoMovieArchetypeRefusal} For a value other than the fixed
   *   figure.
   */
  export function create(
    params: AutoMovieArchetypeDinghy.IParams = {},
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeDinghy.Affordance,
    AutoMovieArchetypeDinghy.Dimension
  > {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeDinghy.Dimension> =
      new AutoMovieArchetypeDrawSession(
        "dinghy",
        AutoMovieArchetypeDinghy.UNITS,
        seed,
        params,
      );
    const dimensions: Record<AutoMovieArchetypeDinghy.Dimension, number> =
      draw.dimensions(AutoMovieArchetypeDinghy.BANDS);
    const builder: Build = new AutoMovieArchetypeBuilder({
      material: "composite",
      acoustic: "plastic",
      name: "two-person sailing dinghy",
      id: params.id,
      draw,
    });
    hull(builder, dimensions.length, dimensions.beam);
    mainRig(builder, dimensions.length);
    helm(builder, dimensions.length);
    return builder.build(dimensions.mass);
  }

  /* Reference dimensions and the model's named crew and rig contacts. */
  /**
   * The affordance ids. The bow points along `+Z` and the waterline is `Y = 0`:
   *
   * - `helmDeck`, `crewDeck`: the cockpit floor's two stands, the helm's 0.3 m
   *   aft of the middle and the crew's 0.34 m forward, so the crew's ends at the
   *   cockpit's fore edge, 0.18 m aft of the mast, each an unrotated surface
   *   frame with `+Y` up, 0.76 m long along `Z` and most of the beam wide. The
   *   boom crosses both 1.16 m above the floor.
   * - `boom`: the boom's gooseneck at the mast, a hinge with a vertical `+Y` axis
   *   that swings the boom and the sail up to 65 degrees to either side.
   * - `clew`: the boom's aft end, where the sheet attaches, an unrotated socket
   *   riding `boom`.
   * - `sheetBlock`: the mainsheet's block on the cockpit floor near the middle,
   *   an unrotated socket the sheet runs through from the clew.
   * - `sheetSwing`: the sheet tail's swing about the block's vertical, up to 180
   *   degrees to either side, so it leaves the block toward the helm's hand.
   * - `sheetLift`: the tail's lift about a level axis at the block, up to 40
   *   degrees one way and 60 the other, riding `sheetSwing`.
   * - `mainSheet`: the sheet's free tail, a 0.6 m rope the helm's forward hand
   *   holds anywhere along it in a power grip round its 18 mm, riding
   *   `sheetLift`; any turn about it is the same grasp.
   * - `rudder`: the rudder's pivot at the stern, a hinge with a vertical `+Y`
   *   axis that turns the blade and tiller up to 40 degrees to either side.
   * - `tillerEnd`: the tiller's forward end, an unrotated socket riding `rudder`,
   *   where the extension's joint sits.
   * - `extensionSwing`: the extension's swing about the tiller end's vertical, up
   *   to 120 degrees to either side, riding `rudder`.
   * - `extensionLift`: the extension's lift about a level axis at the tiller's
   *   end, up to 90 degrees up and 20 down, riding `extensionSwing`.
   * - `tiller`: the extension's grip, 60% of the way to its tip, a 0.5 m handle
   *   the helm's aft hand holds in a power grip round its 25 mm, riding
   *   `extensionLift`.
   */
  export type Affordance =
    | "helmDeck"
    | "crewDeck"
    | "boom"
    | "rudder"
    | "tillerEnd"
    | "extensionSwing"
    | "extensionLift"
    | "tiller"
    | "mainSheet"
    | "clew"
    | "sheetBlock"
    | "sheetSwing"
    | "sheetLift";
  /**
   * The tiller extension's length from its joint to its tip, metres: a staged
   * estimate.
   */
  export const EXTENSION: number = 0.75;

  /** Overall length and beam in metres, hull and rig mass in kilograms. */
  export type Dimension = "length" | "beam" | "mass";
  /** Optional scene ID and values equal to the figures in {@link BANDS}. */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Scene subject ID. Defaults to `dinghy`. */
    id?: string;
  }
  /** Units of fixed reference dimensions. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    beam: "m",
    mass: "kg",
  };
  /**
   * Fixed reference hull envelope and estimated complete mass.
   *
   * The 82 kg includes the published 73 kg hull and a staged 9 kg rig.
   */
  export const BANDS: Readonly<Record<Dimension, IAutoMovieArchetypeBand>> = {
    length: AutoMovieArchetypeBand.metres(
      3.64,
      3.64,
      AutoMovieArchetypeDinghyData.HULL,
    ),
    beam: AutoMovieArchetypeBand.metres(
      1.42,
      1.42,
      AutoMovieArchetypeDinghyData.HULL,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      82,
      82,
      `${AutoMovieArchetypeDinghyData.HULL}. Published hull 73 kg with provisional 9 kg rig (${AutoMovieArchetypeDinghyData.RIG}).`,
      true,
    ),
  };
}

const PAINT: string = "#1c668e";
const DECK: string = "#dfebee";
const SPARS: string = "#989c9e";
const FLOOR: number = 0.02;
const MAIN_AREA: number = 5.5;

/*
 * Thin hull cells on one longitudinal section family beneath the common cockpit
 * floor.
 */
function hull(builder: Build, length: number, beam: number): void {
  const rim: number = 0.31;
  const panels: readonly ISection[] = [
    { z: -length / 2, half: beam * 0.39, keel: -0.1 },
    { z: -length * 0.3, half: beam / 2, keel: -0.2 },
    { z: length * 0.17, half: beam / 2, keel: -0.2 },
    { z: length * 0.38, half: beam * 0.32, keel: -0.125 },
    { z: length / 2, half: 0.02, keel: 0.12 },
  ];
  function ring(s: ISection, inner: boolean): IAutoMovieVector3[] {
    const width: number = s.half * (inner ? 0.94 : 1);
    const keel: number = s.keel + (inner ? 0.017 : 0);
    return [
      AutoMovieArchetypeDinghyData.v(-width, rim, s.z),
      AutoMovieArchetypeDinghyData.v(-width * 0.76, keel + 0.06, s.z),
      AutoMovieArchetypeDinghyData.v(-width * 0.44, keel, s.z),
      AutoMovieArchetypeDinghyData.v(width * 0.44, keel, s.z),
      AutoMovieArchetypeDinghyData.v(width * 0.76, keel + 0.06, s.z),
      AutoMovieArchetypeDinghyData.v(width, rim, s.z),
    ];
  }
  const frames: readonly IRing[] = panels.map(
    (p: ISection): IRing => ({
      inner: ring(p, true),
      outer: ring(p, false),
    }),
  );
  for (let i: number = 0; i + 1 < frames.length; ++i)
    for (let j: number = 0; j < 5; ++j)
      builder.convex(
        `shell-${i}-${j}`,
        [frames[i]!, frames[i + 1]!].flatMap(({ inner, outer }) => [
          inner[j]!,
          inner[j + 1]!,
          outer[j]!,
          outer[j + 1]!,
        ]),
        undefined,
        { color: PAINT },
      );
  for (const [name, frame, inward] of [
    ["transom", frames[0]!, 0.017],
    ["stem", frames.at(-1)!, -0.017],
  ] as const)
    builder.convex(
      name,
      frame.outer.flatMap((point) => [
        point,
        { ...point, z: point.z + inward },
      ]),
      undefined,
      { color: PAINT },
    );
  const width: number = beam * 0.78;
  const depth: number = length * 0.62;
  builder.box(
    "cockpit",
    AutoMovieArchetypeDinghyData.v(width, 0.055, depth),
    AutoMovieArchetypeDinghyData.v(0, FLOOR - 0.0275, -length * 0.11),
    {
      color: DECK,
    },
  );
  for (const [id, z] of [
    ["helmDeck", -0.3],
    ["crewDeck", 0.34],
  ] as const)
    builder.affordance({
      id,
      kind: "surface",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieArchetypeDinghyData.v(0, FLOOR, z),
      ),
      extent: null,
      width,
      depth: 0.76,
    });
  builder.box(
    "daggerboard",
    AutoMovieArchetypeDinghyData.v(0.046, 0.56, 0.29),
    AutoMovieArchetypeDinghyData.v(0, -0.37, 0.51),
    {
      color: SPARS,
    },
  );
}

/*
 * Main sail, boom and sheet, sharing the mast pivot and a posed hand end.
 */
function mainRig(builder: Build, length: number): void {
  const tack: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(
    0,
    1.18,
    length * 0.25,
  );
  const boomLength: number = length * 0.64;
  const clew: IAutoMovieVector3 = { ...tack, z: tack.z - boomLength };
  const head: IAutoMovieVector3 = {
    ...tack,
    y: tack.y + (2 * MAIN_AREA) / boomLength,
  };
  const band: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(clew, head)(
    0.29,
  );
  const luff: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(tack, head)(
    0.29,
  );
  builder.rod(
    "mast",
    0.045,
    AutoMovieArchetypeDinghyData.v(0, FLOOR, tack.z),
    { ...head, y: head.y + 0.08 },
    { color: SPARS },
  );
  builder.rod("boom-beam", 0.036, tack, clew, { color: SPARS });
  for (const [id, face, color] of [
    ["sail-lower", [tack, clew, band, luff], "#f8f5ec"],
    ["sail-upper", [luff, band, head], "#cc3d44"],
  ] as const)
    builder.convex(
      id,
      face.flatMap((point) => [
        AutoMovieArchetypeDinghyData.v(-0.006, point.y, point.z),
        AutoMovieArchetypeDinghyData.v(0.006, point.y, point.z),
      ]),
      undefined,
      { color },
    );
  builder.affordance({
    id: "boom",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      tack,
      AutoMovieArchetypeDinghyData.v(0, 1, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, -1),
    ),
    extent: null,
    reverse: 65,
    travel: 65,
    parts: ["boom-beam", "sail-lower", "sail-upper"],
  });
  builder.affordance({
    id: "clew",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(clew),
    extent: null,
    rides: "boom",
  });
  // Centre mainsheet: the sheet runs from the clew down to a floor block,
  // and its tail leads up from the block to the helm's forward hand.
  const block: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(
    0,
    FLOOR + 0.11,
    -0.05,
  );
  const take: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(0, 0.7, 0.45);
  builder.ball("sheet-block", 0.049, block, { color: SPARS });
  builder.affordance({
    id: "sheetBlock",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(block),
    extent: null,
  });
  // The tail leaves the block wherever the hand leads it: it swings and
  // lifts about the block.
  builder.affordance({
    id: "sheetSwing",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      block,
      AutoMovieArchetypeDinghyData.v(0, 1, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    travel: 180,
  });
  builder.affordance({
    id: "sheetLift",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      block,
      AutoMovieArchetypeDinghyData.v(-1, 0, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    reverse: 60,
    travel: 40,
    rides: "sheetSwing",
  });
  builder.affordance({
    id: "mainSheet",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      take,
      AutoMovieArchetypeDinghyData.v(0, 0, -1),
      AutoMovieEngineVector3.subtract(take, block),
    ),
    extent: null,
    grip: "power",
    aperture: 0.018,
    // A hand takes the rope tail anywhere along its free run.
    length: 0.6,
    rides: "sheetLift",
  });
  builder.span(
    "main-sheet-return",
    { type: "affordance", affordance: "clew" },
    { type: "affordance", affordance: "sheetBlock" },
    0.008,
    {
      color: "#d7be77",
    },
  );
  builder.span(
    "main-sheet-tail",
    { type: "affordance", affordance: "sheetBlock" },
    { type: "affordance", affordance: "mainSheet", overhang: 0.08 },
    0.008,
    {
      color: "#d7be77",
    },
  );
}

/*
 * The stern pivot carries the below-water blade and the tiller. At the tiller's
 * end a universal joint carries the extension: it swings about the end's
 * vertical (`extensionSwing`) and lifts about its horizontal (`extensionLift`),
 * so the helm's hand carries the extension's grip where it holds it, as a real
 * hinged tiller extension does.
 */
function helm(builder: Build, length: number): void {
  const pivot: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(
    0,
    0.32,
    -length / 2,
  );
  const end: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(0, 0.42, -0.95);
  const tip: IAutoMovieVector3 = AutoMovieArchetypeDinghyData.v(
    0,
    end.y,
    end.z + AutoMovieArchetypeDinghy.EXTENSION,
  );
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(end, tip)(
    0.6,
  );
  builder.box(
    "rudder-blade",
    AutoMovieArchetypeDinghyData.v(0.049, 0.72, 0.29),
    AutoMovieArchetypeDinghyData.v(0, -0.21, pivot.z - 0.08),
    {
      color: SPARS,
    },
  );
  builder.rod("tiller", 0.021, pivot, end, { color: SPARS });
  builder.rod("tiller-extension", 0.017, end, tip, { color: "#30353b" });
  builder.affordance({
    id: "rudder",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      AutoMovieArchetypeDinghyData.v(0, 1, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    reverse: 40,
    travel: 40,
    parts: ["rudder-blade", "tiller"],
  });
  builder.affordance({
    id: "tillerEnd",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(end),
    extent: null,
    rides: "rudder",
  });
  builder.affordance({
    id: "extensionSwing",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      end,
      AutoMovieArchetypeDinghyData.v(0, 1, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    travel: 120,
    rides: "rudder",
  });
  builder.affordance({
    id: "extensionLift",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      end,
      AutoMovieArchetypeDinghyData.v(-1, 0, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    reverse: 20,
    travel: 90,
    parts: ["tiller-extension"],
    rides: "extensionSwing",
  });
  builder.affordance({
    id: "tiller",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      grip,
      AutoMovieArchetypeDinghyData.v(0, 1, 0),
      AutoMovieArchetypeDinghyData.v(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 0.025,
    length: 0.5,
    rides: "extensionLift",
  });
}

type Build = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeDinghy.Affordance,
  AutoMovieArchetypeDinghy.Dimension
>;

/*
 * One transverse hull section: its station along +Z, half-beam at the rim and
 * keel height, metres.
 */
interface ISection {
  /*
   * Station along the hull, metres from midships.
   */
  z: number;

  /*
   * Half-beam at the sheer, metres.
   */
  half: number;

  /*
   * Keel height relative to the waterline, metres.
   */
  keel: number;
}

/*
 * A section's inner and outer skin outlines, port to starboard.
 */
interface IRing {
  /*
   * Inner skin points.
   */
  inner: IAutoMovieVector3[];

  /*
   * Outer skin points.
   */
  outer: IAutoMovieVector3[];
}
