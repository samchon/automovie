import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeAppliance } from "../../architecture/AutoMovieArchetypeAppliance";
import { WasherDrum } from "./WasherDrum";

/*
 * The parts and contacts the named appliance producers build from their drawn
 * dimensions, with the makers' measured counts and openings and the estimated
 * construction sizes.
 *
 * Every function stands its appliance with its back at the origin's `Z`,
 * centred on `X`, its front toward `+Z`. Every contact's place and every
 * articulation's range comes from a cited band or is derived from one; the
 * estimates below size only parts no act reads.
 */
export namespace ApplianceConstruction {
  /*
   * A fridge's shelves, as the maker gives them (Bosch KGN36NL30M, four fridge
   * shelves).
   */
  export const SHELVES: number = 4;

  /*
   * The freezer's share of a fridge-freezer's height: its 87 l of the 302 l net
   * capacity of the Bosch KGN36NL30M, the compartments sharing one width and
   * depth.
   */
  export const FREEZER: number = 87 / 302;

  /*
   * A fridge door's opening, degrees: the 90 degrees a Bosch KGN 36A63's door
   * opens to 55 mm from the wall
   * (https://www.manualsdir.com/manuals/17511/bosch-kgn-36a63.html?page=6).
   */
  export const FRIDGE_SWING: number = 90;

  /*
   * A washing machine door's opening, degrees: the WAN28255GB's "160° opening"
   * on Bosch's sheet
   * (https://media3.bosch-home.com/Documents/specsheet/en-GB/WAN28255GB.pdf).
   */
  export const WASHER_SWING: number = 160;

  /*
   * A cooker's hob zones and their diameters, metres, as the Bosch PKF675FP2E
   * hob gives them (https://bosch-home.com/za/en/mkt-product/PKF675FP2E).
   */
  export const ZONES: readonly number[] = [0.145, 0.145, 0.18, 0.21];

  /*
   * The construction sizes no source read gives, metres, each an estimate no
   * act reads and no band declares:
   *
   * - `wall`: a fridge's wall; `door`: a door's thickness; `handle`: how far a
   *   fridge handle bar stands out from its door; `shelf`: a glass shelf's
   *   thickness.
   * - `plinth`, `fascia`: a cooker's drawn plinth and control fascia; `panel`: a
   *   washing machine's control panel, above its door.
   */
  export const ESTIMATES: Readonly<IEstimates> = {
    wall: 0.04,
    door: 0.05,
    handle: 0.04,
    shelf: 0.006,
    plinth: 0.1,
    fascia: 0.1,
    panel: 0.15,
  };

  /*
   * A fridge-freezer: a solid freezer block under a hollow fridge whose four
   * walls and four glass shelves are parts, a door on each, hinged on the `+X`
   * edge, and a handle bar on each near the free edge.
   *
   * `fridgeHandle` is the fridge door's free edge at the drawn pull height,
   * `freezerHandle` the freezer door's free edge at its top; each rides its
   * door.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function refrigerator(builder: Builder, d: Drawn): void {
    const height: number = d.height!;
    const width: number = d.width!;
    const carcass: number = d.depth! - ESTIMATES.door - ESTIMATES.handle;
    const freezer: number = height * FREEZER;
    const face: number = carcass + ESTIMATES.door;
    const inner: number = width - 2 * ESTIMATES.wall;
    const fridge: number = height - freezer;
    builder.box(
      "freezer",
      AutoMovieEngineVector3.create(width, freezer, carcass),
      AutoMovieEngineVector3.create(0, freezer / 2, carcass / 2),
      { color: WHITE },
    );
    for (const [id, sign] of [
      ["side-left", 1],
      ["side-right", -1],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(ESTIMATES.wall, fridge, carcass),
        AutoMovieEngineVector3.create(
          (sign * (width - ESTIMATES.wall)) / 2,
          freezer + fridge / 2,
          carcass / 2,
        ),
        { color: WHITE },
      );
    builder.box(
      "roof",
      AutoMovieEngineVector3.create(inner, ESTIMATES.wall, carcass),
      AutoMovieEngineVector3.create(
        0,
        height - ESTIMATES.wall / 2,
        carcass / 2,
      ),
      { color: WHITE },
    );
    builder.box(
      "back",
      AutoMovieEngineVector3.create(
        inner,
        fridge - ESTIMATES.wall,
        ESTIMATES.wall,
      ),
      AutoMovieEngineVector3.create(
        0,
        freezer + (fridge - ESTIMATES.wall) / 2,
        ESTIMATES.wall / 2,
      ),
      { color: WHITE },
    );

    // The shelves stand at even steps up the fridge's inside.
    const shelfDepth: number = carcass - ESTIMATES.wall;
    for (let k: number = 1; k <= SHELVES; k++) {
      const y: number =
        freezer + ((fridge - ESTIMATES.wall) * k) / (SHELVES + 1);
      builder.box(
        `shelf-${k}`,
        AutoMovieEngineVector3.create(inner, ESTIMATES.shelf, shelfDepth),
        AutoMovieEngineVector3.create(
          0,
          y - ESTIMATES.shelf / 2,
          ESTIMATES.wall + shelfDepth / 2,
        ),
        { color: "#cfe3e8", density: 2.5 },
      );
      builder.affordance({
        id: `shelf${k}`,
        kind: "stack-top",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(0, y, ESTIMATES.wall + shelfDepth / 2),
        ),
        extent: rectangle(inner, shelfDepth),
      });
    }

    // A door on each section; each handle is the door's free edge, where a bar stands out from the door.
    const radius: number = 0.0125;
    const bar: number = face + ESTIMATES.handle - radius;
    const edge: number = -width / 2;
    const barX: number = edge + radius;
    for (const [door, handle, bottom, top, grip] of [
      ["fridgeDoor", "fridgeHandle", freezer, height, d.pullHeight!],
      ["freezerDoor", "freezerHandle", 0, freezer, freezer],
    ] as const) {
      builder.box(
        `${door}-leaf`,
        AutoMovieEngineVector3.create(width, top - bottom, ESTIMATES.door),
        AutoMovieEngineVector3.create(
          0,
          (top + bottom) / 2,
          carcass + ESTIMATES.door / 2,
        ),
        { color: WHITE },
      );
      const low: number = Math.min(grip - 0.15, top - 0.3);
      builder.rod(
        `${handle}-bar`,
        radius,
        AutoMovieEngineVector3.create(barX, low, bar),
        AutoMovieEngineVector3.create(barX, low + 0.3, bar),
        { color: METAL },
      );
      builder.affordance({
        id: door,
        kind: "hinge",
        frame: sideHinge(
          AutoMovieEngineVector3.create(width / 2, (top + bottom) / 2, face),
          1,
        ),
        extent: null,
        travel: FRIDGE_SWING,
        parts: [`${door}-leaf`, `${handle}-bar`],
      });
      builder.affordance({
        id: handle,
        kind: "handle",
        symmetry: "round",
        frame: AutoMovieArchetypeFrame.facing(
          AutoMovieEngineVector3.create(barX, grip, bar),
          AutoMovieEngineVector3.create(0, 0, 1),
          AutoMovieEngineVector3.create(0, 1, 0),
        ),
        extent: null,
        grip: "power",
        rides: door,
      });
    }
  }

  /*
   * A freestanding cooker: a body behind a door on its plinth and a fascia
   * above it, the hob's four zones in the top's quarters, a handle across the
   * door's top and four knobs along the fascia.
   *
   * The hob and its zones are contacts; the oven door, its handle and the knobs
   * are drawn but are not contacts, since no source read places them or gives
   * their travel.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function cooker(builder: Builder, d: Drawn): void {
    const height: number = d.height!;
    const width: number = d.width!;
    const depth: number = d.depth!;
    const body: number = depth - ESTIMATES.door;
    builder.box(
      "body",
      AutoMovieEngineVector3.create(width, height, body),
      AutoMovieEngineVector3.create(0, height / 2, body / 2),
      {
        color: WHITE,
      },
    );
    builder.box(
      "fascia",
      AutoMovieEngineVector3.create(width, ESTIMATES.fascia, ESTIMATES.door),
      AutoMovieEngineVector3.create(
        0,
        height - ESTIMATES.fascia / 2,
        body + ESTIMATES.door / 2,
      ),
      { color: WHITE },
    );
    builder.box(
      "plinth",
      AutoMovieEngineVector3.create(width, ESTIMATES.plinth, ESTIMATES.door),
      AutoMovieEngineVector3.create(
        0,
        ESTIMATES.plinth / 2,
        body + ESTIMATES.door / 2,
      ),
      { color: DARK },
    );
    const door: number = height - ESTIMATES.fascia - ESTIMATES.plinth;
    builder.box(
      "oven-door",
      AutoMovieEngineVector3.create(width, door, ESTIMATES.door),
      AutoMovieEngineVector3.create(
        0,
        ESTIMATES.plinth + door / 2,
        body + ESTIMATES.door / 2,
      ),
      { color: DARK },
    );
    const handleY: number = ESTIMATES.plinth + door - 0.05;
    builder.rod(
      "oven-handle",
      0.01,
      AutoMovieEngineVector3.create(-0.22, handleY, depth + 0.03),
      AutoMovieEngineVector3.create(0.22, handleY, depth + 0.03),
      { color: METAL },
    );
    builder.affordance({
      id: "top",
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, body / 2),
      ),
      extent: rectangle(width, body),
    });
    ZONES.forEach((diameter: number, index: number): void => {
      const k: number = index + 1;
      const x: number = (index % 2 === 0 ? -1 : 1) * (width / 4);
      const z: number = index < 2 ? (body * 3) / 4 : body / 4;
      builder.rod(
        `zone-${k}`,
        diameter / 2,
        AutoMovieEngineVector3.create(x, height - 0.004, z),
        AutoMovieEngineVector3.create(x, height, z),
        { color: DARK },
      );
      builder.affordance({
        id: `zone${k}`,
        kind: "stack-top",
        frame: AutoMovieArchetypeFrame.upright(
          AutoMovieEngineVector3.create(x, height, z),
        ),
        extent: rectangle(diameter, diameter),
      });
      const knobX: number = width * (-0.3 + 0.2 * index);
      const knobY: number = height - ESTIMATES.fascia / 2;
      builder.rod(
        `knob-${k}`,
        0.018,
        AutoMovieEngineVector3.create(knobX, knobY, depth),
        AutoMovieEngineVector3.create(knobX, knobY, depth + 0.025),
        { color: "#55595f" },
      );
    });
  }

  /*
   * A countertop microwave: walls round the maker's cavity, the cavity on the
   * `-X` side behind a door hinged on that edge, and the control panel on the
   * `+X` side.
   *
   * The side wall is as thick as the top and the bottom, half the height the
   * cavity leaves; the door and the back share equally what the depth leaves in
   * front of and behind the cavity. The door's hinge states no travel, since
   * the maker gives no opening angle: it stays shut until one is read.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function microwave(builder: Builder, d: Drawn): void {
    const height: number = d.height!;
    const width: number = d.width!;
    const depth: number = d.depth!;
    const ch: number = d.cavityHeight!;
    const cw: number = d.cavityWidth!;
    const cd: number = d.cavityDepth!;
    const wall: number = (height - ch) / 2;
    const door: number = (depth - cd) / 2;
    const back: number = door;
    const left: number = -width / 2;
    const centre: number = left + wall + cw / 2;
    const shell: number = depth - door;
    for (const [id, y] of [
      ["bottom", wall / 2],
      ["roof", height - wall / 2],
    ] as const)
      builder.box(
        id,
        AutoMovieEngineVector3.create(wall + cw, wall, shell),
        AutoMovieEngineVector3.create(left + (wall + cw) / 2, y, shell / 2),
        { color: WHITE },
      );
    builder.box(
      "side",
      AutoMovieEngineVector3.create(wall, ch, shell),
      AutoMovieEngineVector3.create(left + wall / 2, height / 2, shell / 2),
      { color: WHITE },
    );
    builder.box(
      "back",
      AutoMovieEngineVector3.create(cw, ch, back),
      AutoMovieEngineVector3.create(centre, height / 2, back / 2),
      {
        color: WHITE,
      },
    );
    const panel: number = width - wall - cw;
    builder.box(
      "panel",
      AutoMovieEngineVector3.create(panel, height, depth),
      AutoMovieEngineVector3.create(
        width / 2 - panel / 2,
        height / 2,
        depth / 2,
      ),
      { color: DARK },
    );
    builder.box(
      "door-leaf",
      AutoMovieEngineVector3.create(wall + cw, height, door),
      AutoMovieEngineVector3.create(
        left + (wall + cw) / 2,
        height / 2,
        shell + door / 2,
      ),
      { color: DARK },
    );
    builder.affordance({
      id: "door",
      kind: "hinge",
      frame: sideHinge(
        AutoMovieEngineVector3.create(left, height / 2, depth),
        -1,
      ),
      extent: null,
      parts: ["door-leaf"],
    });
    builder.affordance({
      id: "floor",
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(centre, wall, back + cd / 2),
      ),
      extent: rectangle(cw, cd),
    });
    builder.affordance({
      id: "top",
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, depth / 2),
      ),
      extent: rectangle(width, depth),
    });
  }

  /*
   * A front-loading washing machine: the body, a round door across it below the
   * control panel and hinged on its `-X` edge, a handle bar at the door's free
   * edge and the programme dial on the panel's `+X` side.
   *
   * The 160 degree door carries the handle at its free edge. Its opening and
   * stable drum floor remain fixed in the body.
   * Parameter builder: The builder to fill.
   * Parameter d: The drawn dimensions.
   */
  export function washingMachine(builder: Builder, d: Drawn): void {
    const height: number = d.height!;
    const width: number = d.width!;
    const depth: number = d.depth!;
    const body: number = depth - ESTIMATES.door;
    const radius: number = d.door! / 2;
    const centre: number = height - ESTIMATES.panel - radius;
    WasherDrum(builder, width, height, body, centre);
    builder.rod(
      "door-ring",
      radius,
      AutoMovieEngineVector3.create(0, centre, body),
      AutoMovieEngineVector3.create(0, centre, depth),
      {
        color: "#c9ccd1",
      },
    );
    builder.rod(
      "door-handle",
      0.01,
      AutoMovieEngineVector3.create(radius - 0.04, centre - 0.05, depth + 0.01),
      AutoMovieEngineVector3.create(radius - 0.04, centre + 0.05, depth + 0.01),
      { color: DARK },
    );
    const dial: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      width / 2 - 0.1,
      height - ESTIMATES.panel / 2,
      body,
    );
    builder.rod(
      "dial",
      0.03,
      dial,
      AutoMovieEngineVector3.add(
        dial,
        AutoMovieEngineVector3.create(0, 0, 0.03),
      ),
      {
        color: METAL,
      },
    );
    builder.affordance({
      id: "door",
      kind: "hinge",
      frame: sideHinge(
        AutoMovieEngineVector3.create(-radius, centre, depth),
        -1,
      ),
      extent: null,
      travel: WASHER_SWING,
      parts: ["door-ring", "door-handle"],
    });
    builder.affordance({
      id: "doorHandle",
      kind: "handle",
      // The handle is a round bar wrapped alike from any side, like the fridge's.
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.create(radius - 0.04, centre, depth + 0.01),
        AutoMovieEngineVector3.create(0, 0, 1),
        AutoMovieEngineVector3.create(0, 1, 0),
      ),
      extent: null,
      grip: "power",
      length: 0.1,
      aperture: 0.02,
      rides: "door",
    });
    builder.affordance({
      id: "top",
      kind: "stack-top",
      frame: AutoMovieArchetypeFrame.upright(
        AutoMovieEngineVector3.create(0, height, depth / 2),
      ),
      extent: rectangle(width, depth),
    });
  }

  /** The `ESTIMATES`. */
  export interface IEstimates {
    wall: number;
    door: number;
    handle: number;
    shelf: number;
    plinth: number;
    fascia: number;
    panel: number;
  }
}

/*
 * White enamelled steel.
 */
const WHITE: string = "#e9eae6";

/*
 * Dark glass and plastic.
 */
const DARK: string = "#3a3d42";

/*
 * Brushed handles and buttons.
 */
const METAL: string = "#b9bcc0";

/*
 * A rectangle's corners in a stack-top's plane, centred.
 * Parameter width: Along `X`, metres.
 * Parameter depth: Along `Z`, metres.
 * Returns: Four corners.
 */
function rectangle(width: number, depth: number): IAutoMovieVector3[] {
  return [
    AutoMovieEngineVector3.create(-width / 2, 0, -depth / 2),
    AutoMovieEngineVector3.create(width / 2, 0, -depth / 2),
    AutoMovieEngineVector3.create(width / 2, 0, depth / 2),
    AutoMovieEngineVector3.create(-width / 2, 0, depth / 2),
  ];
}

/*
 * A hinge on a door's vertical edge whose positive travel swings the door out
 * toward `+Z`.
 * Parameter at: A point of the hinge line, metres.
 * Parameter side: `+1` for a hinge on the `+X` edge, the door reaching toward `-X`;
 * `-1` for the mirror.
 * Returns: The hinge frame, `+Y` along the line and `+X` toward the door.
 */
function sideHinge(at: IAutoMovieVector3, side: 1 | -1): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.facing(
    at,
    AutoMovieEngineVector3.create(0, side, 0),
    AutoMovieEngineVector3.create(-side, 0, 0),
  );
}

/*
 * The builder every kind's construction fills.
 */
type Builder = AutoMovieArchetypeBuilder<
  AutoMovieArchetypeAppliance.Affordance,
  AutoMovieArchetypeAppliance.Dimension
>;

/*
 * The drawn dimensions of one kind.
 */
type Drawn = Partial<Record<AutoMovieArchetypeAppliance.Dimension, number>>;
