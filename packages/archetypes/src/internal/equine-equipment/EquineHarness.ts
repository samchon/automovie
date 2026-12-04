import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { type AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { QuadrupedBarrel } from "../quadruped-anatomy/QuadrupedBarrel";
import type { EquineTack } from "./EquineTack";

/*
 * A single horse's driving harness, laid on the horse's body: a breast collar
 * with its neck strap, a driving saddle with its tugs, terrets and girth, a
 * backstrap and crupper, hip straps and a breeching, and a bridle with blinkers
 * and a bit.
 *
 * Every strap lies on the body where the fitting guides read put it. The breast
 * collar runs from just behind one elbow round the front of the chest to the
 * other at the point of shoulder's height (IVC Carriage's measuring chart;
 * Harness Stuff: at the point of shoulder, not rubbing it); its ends are the
 * points of draft, where the traces pull. The driving saddle sits where a
 * riding saddle would, its tugs at the barrel's sides on the trunk's axis,
 * where a cart's shafts are held (Harness Stuff: the tugs stay at the saddle's
 * centre in draft), and its terrets on top carry the driving lines back to the
 * driver. The backstrap runs from behind the saddle along the back to the tail,
 * the hip straps down from the croup to the breeching, and the breeching round
 * the hindquarters `breechingDrop` below the point of buttock (Hammill). The
 * bridle's cheekpieces run from the poll to the bit rings at the mouth, a
 * blinker on each.
 */
export namespace EquineHarness {
  /*
   * The construction sizes no source read gives, metres, each an estimate:
   * `strap`, a strap's radius; `pad`, the driving saddle's width, thickness and
   * length; `terret`, a terret's distance either side of the spine and its rise
   * above the pad; `ring`, a buckle's or ring's radius; `blinker`, a blinker's
   * height and length and its place along the cheekpiece from the poll, as a
   * share, since the model has no eye to centre it on (Harness Stuff: the
   * blinker's middle level with the eye's middle); `arc`, how many straight
   * segments draw a curved strap.
   */
  export const ESTIMATES: Readonly<IEstimates> = {
    strap: 0.012,
    pad: { width: 0.24, thickness: 0.04, length: 0.3 },
    terret: { x: 0.08, rise: 0.06 },
    ring: 0.02,
    blinker: { height: 0.08, length: 0.1, along: 0.3 },
    arc: 6,
  };

  /*
   * The parts that ride the head, which a ride turns with it: the head and the
   * bridle.
   */
  export const HEAD: readonly string[] = [
    "head",
    "crown-left",
    "crown-right",
    "cheek-left",
    "cheek-right",
    "blinker-left",
    "blinker-right",
    "bit",
    "bit-left",
    "bit-right",
  ];

  /*
   * The balls a trace or a driving line leaves the horse from, by side: the
   * points of draft at the breast collar's ends, the bit rings, the neck
   * strap's rings and the saddle's terrets. Each is a ball, so a line end names
   * it with the ball's centre, the origin of its own space.
   */
  export const ENDS: Readonly<
    Record<"draft" | "bit" | "ring" | "terret", Readonly<IEndsEntry>>
  > = {
    draft: { left: "draft-left", right: "draft-right" },
    bit: { left: "bit-left", right: "bit-right" },
    ring: { left: "ring-left", right: "ring-right" },
    terret: { left: "terret-left", right: "terret-right" },
  };

  /*
   * A point of the breast collar round the front of the chest, in the horse's
   * space: at the point of draft's height, on the trunk's front end's level
   * section through the two points of draft about the shoulder joints' plane,
   * `angle` radians of that ellipse from the `+X` side toward the front. The
   * front end is a half-ellipsoid, so its level section keeps the barrel's
   * depth-to-width ratio forward of the half-width at that height.
   * Parameter rig: The horse's rest rig.
   * Parameter angle: Parametric radians from the `+X` side, `pi / 2` the
   * chest's front, `pi` the `-X` side.
   * Returns: The point.
   */
  export function chest(
    rig: AutoMovieArchetypeEquine.IRig,
    angle: number,
  ): IAutoMovieVector3 {
    const forward: number =
      (rig.draft.x * rig.barrel.halfDepth) / rig.barrel.halfWidth;
    return AutoMovieEngineVector3.create(
      rig.draft.x * Math.cos(angle),
      rig.draft.y,
      rig.trunk / 2 + forward * Math.sin(angle),
    );
  }

  /*
   * Where a driving line passes on the horse's `+X` side, in the horse's space,
   * and the neck strap it passes through: the bit ring at the mouth's side, the
   * neck strap's foot on the collar and its top over the crest, the strap's
   * ring halfway between, and the saddle's terret; the `-X` side's are their
   * mirror. `lay` builds on these places, and a vehicle reads them to give its
   * lines their length.
   * Parameter rig: The horse's rest rig.
   * Returns: The places, from the bit back.
   */
  export function passes(
    rig: AutoMovieArchetypeEquine.IRig,
  ): Readonly<IPassesResult> {
    const r: number = ESTIMATES.strap;
    const foot: IAutoMovieVector3 = chest(rig, Math.PI / 3);
    const crest: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      rig.crest,
      AutoMovieEngineVector3.create(0, r, 0),
    );
    return {
      bit: AutoMovieEngineVector3.create(
        rig.headRadius + r,
        rig.mouth.y,
        rig.mouth.z,
      ),
      foot,
      crest,
      ring: AutoMovieEngineVector3.scale(
        AutoMovieEngineVector3.add(foot, crest),
        0.5,
      ),
      terret: AutoMovieEngineVector3.create(
        ESTIMATES.terret.x,
        rig.back + ESTIMATES.terret.rise,
        rig.hitch.z,
      ),
    };
  }

  /*
   * Lay the harness on a horse under construction.
   * Parameter builder: The horse under construction, its body laid.
   * Parameter d: The horse's drawn dimensions.
   * Parameter rig: The horse's rest rig.
   */
  export function lay(
    builder: AutoMovieArchetypeBuilder<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >,
    d: EquineTack.Dimensions,
    rig: AutoMovieArchetypeEquine.IRig,
  ): void {
    const r: number = ESTIMATES.strap;
    const barrel: QuadrupedBarrel.ISection = rig.barrel;
    const half: number = rig.trunk / 2;
    const axis: number = rig.back - barrel.halfDepth;
    const strap = { color: LEATHER, share: 0 };
    const metal = { color: METAL, share: 0 };
    const pass: ReturnType<typeof passes> = passes(rig);
    function mirror(p: IAutoMovieVector3, sign: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.create(sign * p.x, p.y, p.z);
    }
    function rods(prefix: string, points: readonly IAutoMovieVector3[]): void {
      return points
        .slice(1)
        .forEach((to: IAutoMovieVector3, k: number): void => {
          builder.rod(`${prefix}-${k + 1}`, r, points[k]!, to, strap);
        });
    }
    function arc(
      at: (angle: number) => IAutoMovieVector3,
      from: number,
      to: number,
    ): IAutoMovieVector3[] {
      return Array.from(
        { length: ESTIMATES.arc + 1 },
        (_: unknown, k: number): IAutoMovieVector3 =>
          at(from + ((to - from) * k) / ESTIMATES.arc),
      );
    }

    // The breast collar: along each side from the point of draft to the shoulder joint's plane, and round the front of the chest between.
    const draft: IAutoMovieVector3 = rig.draft;
    const w: number = draft.x;
    for (const [side, sign] of SIDES) {
      builder.rod(
        `collar-${side}`,
        r,
        mirror(draft, sign),
        AutoMovieEngineVector3.create(sign * w, draft.y, half),
        strap,
      );
      builder.ball(
        ENDS.draft[side],
        ESTIMATES.ring,
        mirror(draft, sign),
        metal,
      );
    }
    rods(
      "collar",
      arc((angle: number): IAutoMovieVector3 => chest(rig, angle), 0, Math.PI),
    );

    // The neck strap: from the collar's front up over the neck just ahead of the withers, a ring on each side carrying a driving line.
    for (const [side, sign] of SIDES) {
      builder.rod(
        `neck-strap-${side}`,
        r,
        mirror(pass.foot, sign),
        pass.crest,
        strap,
      );
      builder.ball(
        ENDS.ring[side],
        ESTIMATES.ring,
        mirror(pass.ring, sign),
        metal,
      );
    }

    // The driving saddle at the hitch, its terrets on top, and the girth round the barrel through the tugs.
    const saddle: number = rig.hitch.z;
    builder.box(
      "pad",
      AutoMovieEngineVector3.create(
        ESTIMATES.pad.width,
        ESTIMATES.pad.thickness,
        ESTIMATES.pad.length,
      ),
      AutoMovieEngineVector3.create(
        0,
        rig.back + ESTIMATES.pad.thickness / 2,
        saddle,
      ),
      { color: LEATHER, share: 0 },
    );
    for (const [side, sign] of SIDES) {
      builder.ball(
        ENDS.terret[side],
        ESTIMATES.ring,
        mirror(pass.terret, sign),
        metal,
      );
      builder.ball(
        `tug-${side}`,
        2 * ESTIMATES.ring,
        AutoMovieEngineVector3.create(
          sign * (barrel.halfWidth + r),
          axis,
          saddle,
        ),
        {
          color: LEATHER,
          share: 0,
        },
      );
    }

    // The girth's centre runs a strap's radius outside the barrel's oval.
    function girth(angle: number): IAutoMovieVector3 {
      const at: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(barrel, angle, r);
      return AutoMovieEngineVector3.create(at.across, axis + at.along, saddle);
    }
    rods("girth", arc(girth, Math.PI / 3, -(4 * Math.PI) / 3));

    // The backstrap from behind the saddle along the back to the croup, the crupper down to the tail's root.
    // The rear end's median section is a circle of the half-depth, the dock in its plane.
    const quarters: IAutoMovieVector3 = rig.quarters;
    const croup: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      quarters.y + barrel.halfDepth + r,
      quarters.z,
    );
    builder.rod(
      "backstrap",
      r,
      AutoMovieEngineVector3.create(
        0,
        rig.back + r,
        saddle - ESTIMATES.pad.length / 2,
      ),
      croup,
      strap,
    );
    builder.rod(
      "crupper",
      r,
      croup,
      AutoMovieEngineVector3.add(
        quarters,
        AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(rig.dock, quarters),
          ),
          barrel.halfDepth + r,
        ),
      ),
      strap,
    );

    // The breeching round the hindquarters' rear end at its drop below the point of buttock, held up by a hip strap on each side.
    // The rear end's level section there is the barrel's oval in miniature, lateral and rearward.
    const seat: number = rig.buttock.y - d.breechingDrop;
    const share: number = Math.sqrt(
      Math.max(0, 1 - (d.breechingDrop / barrel.halfDepth) ** 2),
    );
    const level: QuadrupedBarrel.ISection = {
      halfWidth: barrel.halfWidth * share,
      halfDepth: barrel.halfDepth * share,
    };
    function behind(angle: number): IAutoMovieVector3 {
      const at: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(level, angle, r);
      return AutoMovieEngineVector3.create(
        at.across,
        seat,
        quarters.z - at.along,
      );
    }
    rods("breeching", arc(behind, 0, Math.PI));
    const reach: number = level.halfWidth + r;
    const flank: number = rig.limbs.leftHind[1]!.z;
    for (const [side, sign] of SIDES) {
      builder.rod(
        `breeching-${side}`,
        r,
        AutoMovieEngineVector3.create(sign * reach, seat, quarters.z),
        AutoMovieEngineVector3.create(sign * reach, seat, flank),
        strap,
      );
      const hip: QuadrupedBarrel.IWrap = QuadrupedBarrel.wrap(
        barrel,
        Math.PI / 4,
        r,
      );
      const shoulder: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        sign * hip.across,
        quarters.y + hip.along,
        quarters.z,
      );
      builder.rod(`hip-${side}`, r, croup, shoulder, strap);
      builder.rod(
        `hip-${side}-drop`,
        r,
        shoulder,
        AutoMovieEngineVector3.create(sign * reach, seat, quarters.z),
        strap,
      );
    }

    // The bridle: the crownpiece over the poll, a cheekpiece down each side to its bit ring with a blinker on it, and the bit across the mouth.
    const head: number = rig.headRadius;
    const crown: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      0,
      rig.poll.y + head + r,
      rig.poll.z,
    );
    for (const [side, sign] of SIDES) {
      const top: IAutoMovieVector3 = AutoMovieEngineVector3.create(
        sign * (head + r),
        rig.poll.y,
        rig.poll.z,
      );
      const ring: IAutoMovieVector3 = mirror(pass.bit, sign);
      builder.rod(`crown-${side}`, r, crown, top, strap);
      builder.rod(`cheek-${side}`, r, top, ring, strap);
      builder.ball(ENDS.bit[side], ESTIMATES.ring, ring, metal);
      builder.box(
        `blinker-${side}`,
        AutoMovieEngineVector3.create(
          0.01,
          ESTIMATES.blinker.height,
          ESTIMATES.blinker.length,
        ),
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(
            top,
            AutoMovieEngineVector3.scale(
              AutoMovieEngineVector3.subtract(ring, top),
              ESTIMATES.blinker.along,
            ),
          ),
          AutoMovieEngineVector3.create(sign * r, 0, 0),
        ),
        { color: LEATHER, share: 0 },
      );
    }
    builder.rod(
      "bit",
      ESTIMATES.ring / 2,
      mirror(pass.bit, 1),
      mirror(pass.bit, -1),
      metal,
    );

    // The hitch: the middle between the tugs, where a cart's shafts are held.
    builder.affordance({
      id: "hitch",
      kind: "hook",
      frame: AutoMovieArchetypeFrame.upright(rig.hitch),
      extent: null,
    });
  }

  /*
   * A hooked trace or strap hanging slack between its two world ends: `count`
   * points on a parabola whose middle hangs `sag` metres below the chord, an
   * authored look rather than a cable simulation.
   * Parameter from: The end on the horse, world metres.
   * Parameter to: The end on the vehicle or bar, world metres.
   * Parameter sag: The middle's drop below the chord, metres.
   * Parameter count: The points laid, ends included, at least three.
   * Returns: The points in order.
   */
  export function prepareSlack(
    sag: number,
    count: number,
  ): (from: IAutoMovieVector3, to: IAutoMovieVector3) => IAutoMovieVector3[] {
    const shape = Array.from({ length: count }, (_: unknown, k: number) => {
      const u: number = k / (count - 1);
      return { u, drop: { x: 0, y: -4 * sag * u * (1 - u), z: 0 } };
    });
    return (from: IAutoMovieVector3, to: IAutoMovieVector3): IAutoMovieVector3[] => {
      const line = AutoMovieEngineVector3.prepareLerp(from, to);
      return shape.map(({ u, drop }) =>
        AutoMovieEngineVector3.add(line(u), drop),
      );
    };
  }

  /*
   * The two sides, `+X` first, with the sign of `X` on each: the one list a
   * harness and a harnessed vehicle iterate.
   */
  export const SIDES: readonly (readonly ["left" | "right", number])[] = [
    ["left", 1],
    ["right", -1],
  ];

  /** The `pad` of `ESTIMATES`. */
  export interface IEstimatesPad {
    width: number;
    thickness: number;
    length: number;
  }

  /** The `terret` of `ESTIMATES`. */
  export interface IEstimatesTerret {
    x: number;
    rise: number;
  }

  /** The `blinker` of `ESTIMATES`. */
  export interface IEstimatesBlinker {
    height: number;
    length: number;
    along: number;
  }

  /** The `ENDS`. */
  export interface IEndsEntry {
    left: string;
    right: string;
  }

  /** The result of `passes`. */
  export interface IPassesResult {
    bit: IAutoMovieVector3;
    foot: IAutoMovieVector3;
    crest: IAutoMovieVector3;
    ring: IAutoMovieVector3;
    terret: IAutoMovieVector3;
  }

  /** The `ESTIMATES`. */
  export interface IEstimates {
    strap: number;
    pad: Readonly<IEstimatesPad>;
    terret: Readonly<IEstimatesTerret>;
    ring: number;
    blinker: Readonly<IEstimatesBlinker>;
    arc: number;
  }
}

/*
 * Harness leather.
 */
const LEATHER: string = "#1f1a17";

/*
 * Buckles, rings and the bit.
 */
const METAL: string = "#b9bcc0";
