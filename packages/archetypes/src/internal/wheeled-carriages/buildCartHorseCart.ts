import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { EQUINE_HARNESS_SIDES } from "../equine-equipment/EQUINE_HARNESS_SIDES";
import type { IEquineHarnessPassesResult } from "../equine-equipment/IEquineHarnessPassesResult";
import { passesEquineHarness } from "../equine-equipment/passesEquineHarness";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeCart } from "../../vehicles/AutoMovieArchetypeCart";
import { buildCartWheelPair } from "./buildCartWheelPair";

/**
 * Builds a horse's two-wheeled cart: a body on the axle, a seat over it, two
 * shafts reaching forward level at the horse's tugs, a single tree the traces
 * pull, and the driving lines' held runs behind the terrets.
 */
export function buildCartHorseCart(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeCart.Affordance,
    AutoMovieArchetypeCart.Dimension
  >,
  d: Readonly<Partial<Record<AutoMovieArchetypeCart.Dimension, number>>>,
): void {
  const radius: number = d.wheelDiameter! / 2;
  const horse: AutoMovieArchetypeEquine.IRig = AutoMovieArchetypeEquine.rig({
    withersHeight: d.withersHeight!,
    girth: d.girth!,
  });
  // The shafts lie level at the tugs on the barrel's axis, where its half-width is the full lateral semi-axis.
  const tug: number = horse.back - horse.barrel.halfDepth;
  const barrel: number = horse.barrel.halfWidth;
  const tip: number = AutoMovieArchetypeCart.SINGLE_TREE + d.shaftLength!;
  const coupling: number = tip - AutoMovieArchetypeEquine.SADDLE;
  const seat: number = d.seatHeight!;
  const half: number = d.track! / 2 - 0.08;
  const middle: number = -0.05;
  const edge: number = 0.15;

  // The body: a floor on the axle from behind it to the single tree, a dash at its front, and the seat over the axle.
  builder.box(
    "floor",
    AutoMovieEngineVector3.create(
      2 * half,
      0.04,
      AutoMovieArchetypeCart.SINGLE_TREE + 0.3,
    ),
    AutoMovieEngineVector3.create(
      0,
      radius + 0.02,
      (AutoMovieArchetypeCart.SINGLE_TREE - 0.3) / 2,
    ),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
    },
  );
  builder.box(
    "dash",
    AutoMovieEngineVector3.create(2 * half, 0.4, 0.03),
    AutoMovieEngineVector3.create(
      0,
      radius + 0.24,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
    },
  );
  builder.box(
    "seat-box",
    AutoMovieEngineVector3.create(2 * half, seat - 0.05 - radius, 0.4),
    AutoMovieEngineVector3.create(0, (seat - 0.05 + radius) / 2, middle),
    {
      color: AutoMovieArchetypeCart.COLORS.paint,
    },
  );
  builder.box(
    "cushion",
    AutoMovieEngineVector3.create(2 * half - 0.1, 0.05, 0.4),
    AutoMovieEngineVector3.create(0, seat - 0.025, middle),
    { color: AutoMovieArchetypeCart.COLORS.cloth, density: 0.2 },
  );
  builder.affordance({
    id: "seat",
    kind: "seat",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, seat, edge),
    ),
    extent: null,
    depth: 0.4,
    width: 2 * half - 0.1,
  });
  builder.affordance({
    id: "footboard",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(
        0,
        radius + 0.04,
        (AutoMovieArchetypeCart.SINGLE_TREE + 0.15) / 2,
      ),
    ),
    extent: null,
    width: 2 * half,
    depth: AutoMovieArchetypeCart.SINGLE_TREE - 0.15,
  });

  // The shafts: level at the tugs either side of the barrel, from their tips back to the dash, each held up on a strut from the floor.
  for (const [side, sign] of EQUINE_HARNESS_SIDES) {
    const x: number = sign * (barrel + AutoMovieArchetypeCart.SHAFT_RADIUS);
    builder.rod(
      `shaft-${side}`,
      AutoMovieArchetypeCart.SHAFT_RADIUS,
      AutoMovieEngineVector3.create(x, tug, AutoMovieArchetypeCart.SINGLE_TREE),
      AutoMovieEngineVector3.create(x, tug, tip),
      {
        color: AutoMovieArchetypeCart.COLORS.wood,
      },
    );
    builder.rod(
      `strut-${side}`,
      AutoMovieArchetypeCart.SHAFT_RADIUS,
      AutoMovieEngineVector3.create(
        sign * half,
        radius + 0.04,
        AutoMovieArchetypeCart.SINGLE_TREE,
      ),
      AutoMovieEngineVector3.create(x, tug, AutoMovieArchetypeCart.SINGLE_TREE),
      { color: AutoMovieArchetypeCart.COLORS.wood },
    );
  }
  builder.affordance({
    id: "coupling",
    kind: "hook",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, tug, coupling),
    ),
    extent: null,
  });

  // The single tree across the front at the points of draft's height and spread, hung from a bar between the shafts, so the traces run straight back from the collar.
  const draft: IAutoMovieVector3 = horse.draft;
  builder.rod(
    "bar",
    AutoMovieArchetypeCart.SHAFT_RADIUS,
    AutoMovieEngineVector3.create(
      -(barrel + AutoMovieArchetypeCart.SHAFT_RADIUS),
      tug,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    AutoMovieEngineVector3.create(
      barrel + AutoMovieArchetypeCart.SHAFT_RADIUS,
      tug,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );
  builder.rod(
    "stay",
    AutoMovieArchetypeCart.SHAFT_RADIUS / 2,
    AutoMovieEngineVector3.create(0, tug, AutoMovieArchetypeCart.SINGLE_TREE),
    AutoMovieEngineVector3.create(
      0,
      draft.y,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    {
      color: AutoMovieArchetypeCart.COLORS.metal,
    },
  );
  builder.rod(
    "single-tree",
    AutoMovieArchetypeCart.SHAFT_RADIUS,
    AutoMovieEngineVector3.create(
      -draft.x,
      draft.y,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    AutoMovieEngineVector3.create(
      draft.x,
      draft.y,
      AutoMovieArchetypeCart.SINGLE_TREE,
    ),
    { color: AutoMovieArchetypeCart.COLORS.wood },
  );

  // The driving lines' held runs: each line's length behind its terret, IVC's 14 ft single-horse lines less their run from the bit through the ring to the terret, laid from the terret toward the line's rest point over the seat. The driving act's hands choose where along it they hold.
  const pass: Readonly<IEquineHarnessPassesResult> =
    passesEquineHarness(horse);
  const ahead: number = coupling - horse.hitch.z;
  const used: number =
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(pass.ring, pass.bit),
    ) +
    AutoMovieEngineVector3.length(
      AutoMovieEngineVector3.subtract(pass.terret, pass.ring),
    );
  const run: number = AutoMovieArchetypeCart.LINES - used;
  const rest: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    seat + AutoMovieArchetypeCart.REST.elbow,
    edge,
  );
  for (const [side, sign] of EQUINE_HARNESS_SIDES) {
    const terret: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      sign * pass.terret.x,
      pass.terret.y,
      pass.terret.z + ahead,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(rest, terret),
    );
    const up: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.scale(along, along.y),
    );
    builder.affordance({
      id: `${side}Line`,
      kind: "rein",
      symmetry: "round",
      // `+X` runs forward along the run to the terret, `+Y` up, square to it.
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(
          terret,
          AutoMovieEngineVector3.scale(along, run / 2),
        ),
        up,
        AutoMovieEngineVector3.scale(along, -1),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeCart.LINE,
      length: run,
    });

    // A driver holds the line ahead of the seat, with the two lines kept
    // apart by their terret spacing. The rest of the measured run continues
    // behind the hand. The hand station is provisional for this cart.
    const station: number =
      edge + (AutoMovieArchetypeCart.SINGLE_TREE - edge) / 3;
    const toHand: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.create(
        terret.x,
        terret.y + ((station - terret.z) / along.z) * along.y,
        station,
      ),
      terret,
    );
    const reach: number = AutoMovieEngineVector3.length(toHand);
    const toward: IAutoMovieVector3 =
      reach === 0 ? along : AutoMovieEngineVector3.scale(toHand, 1 / reach);
    const grip: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
      terret,
      toward,
      Math.min(run, reach),
    );
    const handUp: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.scale(toward, toward.y),
    );
    builder.affordance({
      id: `${side}LineGrip`,
      kind: "rein",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        grip,
        handUp,
        AutoMovieEngineVector3.scale(toward, -1),
      ),
      extent: null,
      grip: "power",
      aperture: AutoMovieArchetypeCart.LINE,
    });
    builder.affordance({
      id: `${side}LineEnd`,
      kind: "rein",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.addScaled(terret, toward, run),
        handUp,
        AutoMovieEngineVector3.scale(toward, -1),
      ),
      extent: null,
    });
  }
  buildCartWheelPair(builder, {
    track: d.track!,
    radius,
    spokes: 12,
    z: 0,
    prefix: "",
    spins: ["leftSpin", "rightSpin"],
  });
}
