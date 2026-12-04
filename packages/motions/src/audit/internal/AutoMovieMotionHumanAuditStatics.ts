import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanAuditMeasure,
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanBody,
  IAutoMovieResolveCenterOfMass,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanContactWindow } from "../../law/internal/HumanContactWindow";
import { prepareHumanGroundFrame } from "../../law/internal/prepareHumanGroundFrame";
import { prepareHumanSupportPatch } from "../../posture/internal/prepareHumanSupportPatch";
import { AutoMovieMotionHumanAuditMotion } from "./AutoMovieMotionHumanAuditMotion";

/*
 * Whether the loads a motion declares on its contacts can hold the body still.
 * A still body's support forces balance its weight along the weight's line of
 * action, so their resultant passes through the point under the centre of mass
 * (the static equilibrium of a rigid body). A contact bearing a share `w` of
 * the weight acts at its centre of pressure, somewhere within its contact
 * patch, so the points the resultant can pass through are the load-weighted
 * Minkowski sum `Σ w P` of the patches, the shares normalized to sum to one.
 * The reading is how far, horizontally, the centre of mass lies outside that
 * region, zero inside.
 *
 * A foot's patch is the outline of its sole where it bears (`readHumanFoot`,
 * the base of support's own owner); every other contact's patch is its point,
 * the engine's point of its `region` or of its part's default region
 * (`HumanContactWindow.REGIONS`), on the displayed bones. An instant is read
 * when at least one bearing window is open, every open bearing window declares
 * its `load` and one load is positive, since an undeclared share has no weight
 * to check, and when the body is held: its extrapolated centre lies no further
 * from the centre than the bound itself (Hof, Gazendam and Sinke 2005, `x + v /
 * ω0`), so a moving centre's own lead cannot pass for a static error.
 */
export namespace AutoMovieMotionHumanAuditStatics {
  /*
   * An open bearing window with the reader of its patch.
   */
  export interface IOpen {
    /*
     * The window.
     */
    window: IAutoMovieMotionHumanAuditMotion.IWindow;

    /*
     * Its patch's points on the posed bones and the support's placement.
     */
    patch: ReturnType<typeof prepareHumanSupportPatch>;

    /*
     * Its support's frame by film second, when its material reads one.
     */
    support: ((t: number) => IAutoMovieRigidTransform) | undefined;
  }

  /*
   * The bound on the reading, as a share of stature: 2 % (the
   * motion-dynamics-core campaign's acceptance).
   */
  export const SHARE: number = 0.02;

  /*
   * The worst horizontal distance by which the centre of mass lies outside the
   * load-weighted region of the contact patches, over the held instants with
   * declared loads.
   * Parameter motion: The motion.
   * Parameter subject: The person.
   * Parameter body: Their body.
   * Parameter rate: Grid samples per second.
   * Returns: Metres (zero when nothing is read or nothing lies outside), with
   * the windows and the second.
   */
  export function measure(
    motion: IAutoMovieMotionHumanAuditMotion,
    subject: string,
    body: IAutoMovieMotionHumanBody,
    rate: number = 24,
  ): IAutoMovieMotionHumanAuditMeasure {
    const windows: IAutoMovieMotionHumanAuditMotion.IWindow[] =
      AutoMovieMotionHumanAuditMotion.windows(motion, subject);
    const lead: number =
      1 /
      AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassFrequency(
        AutoMovieEngineKinematics.resolveAutoMovieCenterOfMassPendulum(
          body.measure.hipHeight,
        ),
      );
    const bound: number = SHARE * body.measure.stature;
    const times: number[] = AutoMovieMotionHumanAuditMotion.grid(
      0,
      motion.end,
      rate,
    );

    const model: IAutoMovieResolveCenterOfMass.IModel = body.massModel;
    const bonesAt: (t: number) => IAutoMovieResolvedBones =
      motion.bones(subject);
    const centre: (bones: IAutoMovieResolvedBones) => IAutoMovieVector3 =
      AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassPlace(model);
    const bearing: (t: number) => IOpen[] = prepareBearing(
      body,
      motion,
      windows,
    );
    const region: (
      bones: IAutoMovieResolvedBones,
      open: readonly IOpen[],
      t: number,
    ) => IAutoMovieVector3[] = prepareRegion();
    let worst: IAutoMovieMotionHumanAuditMeasure = {
      value: 0,
      time: 0,
      where: "none",
    };
    for (let i: number = 0; i < times.length; i++) {
      const t: number = times[i]!;
      const open: IOpen[] = bearing(t);
      if (
        open.length === 0 ||
        open.some((o: IOpen): boolean => o.window.contact.load === undefined) ||
        !open.some((o: IOpen): boolean => o.window.contact.load! > 0)
      )
        continue;

      // Held: the extrapolated centre stays within the bound of the centre.
      const before: number = Math.max(0, i - 1);
      const after: number = Math.min(times.length - 1, i + 1);
      const a: IAutoMovieVector3 = centre(bonesAt(times[before]!));
      const b: IAutoMovieVector3 = centre(bonesAt(times[after]!));
      const span: number = times[after]! - times[before]!;
      const speed: number =
        span > 0 ? Math.hypot(b.x - a.x, b.z - a.z) / span : 0;
      if (speed * lead > bound) continue;

      const bones: IAutoMovieResolvedBones = bonesAt(t);
      const here: IAutoMovieVector3 = centre(bones);
      const value: number = Math.max(
        0,
        -AutoMovieEngineKinematics.prepareResolveAutoMovieCenterOfMassMargin(
          region(bones, open, t),
        )(here),
      );
      if (value > worst.value)
        worst = {
          value,
          time: t,
          where: open
            .map(
              ({ window: w }: IOpen): string =>
                `${w.action} ${w.contact.part} ${w.contact.load}`,
            )
            .join(", "),
        };
    }
    return worst;
  }

  /*
   * The bearing windows open at an instant: those of a kind that bears the body
   * (`HumanContactWindow.BEARING`), or of any kind with a declared load.
   * Parameter body: The body.
   * Parameter motion: The motion.
   * Parameter windows: The person's windows, film seconds.
   * Returns: The reader of the open bearing windows at a film second, each with
   * the reader of its patch.
   */
  export function prepareBearing(
    body: IAutoMovieMotionHumanBody,
    motion: IAutoMovieMotionHumanAuditMotion,
    windows: readonly IAutoMovieMotionHumanAuditMotion.IWindow[],
  ): (t: number) => IOpen[] {
    const borne: readonly IAutoMovieMotionHumanAuditMotion.IWindow[] =
      windows.filter(
        (w: IAutoMovieMotionHumanAuditMotion.IWindow): boolean =>
          HumanContactWindow.BEARING.includes(w.contact.kind) ||
          w.contact.load !== undefined,
      );
    const holds: readonly ((t: number) => boolean)[] = borne.map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): ((t: number) => boolean) =>
        AutoMovieMotionHumanAuditMotion.prepareHolds(motion, w),
    );
    const patches: readonly IOpen[] = borne.map(
      (w: IAutoMovieMotionHumanAuditMotion.IWindow): IOpen => {
        const { support, material } = w.contact;
        const frame: IAutoMovieRigidTransform | undefined =
          material !== undefined && support.kind === "ground"
            ? prepareHumanGroundFrame(support)
            : undefined;
        return {
          window: w,
          patch: prepareHumanSupportPatch(body, w.contact),
          support: frame !== undefined
            ? (): IAutoMovieRigidTransform => ({
                position: { ...frame.position },
                rotation: { ...frame.rotation },
              })
            : material === undefined ? undefined : motion.support?.(support),
        };
      },
    );
    return (t: number): IOpen[] =>
      patches.filter((_: IOpen, index: number): boolean => holds[index]!(t));
  }

  /*
   * The load-weighted Minkowski sum of the open windows' patches, the shares
   * normalized to sum to one: the hull of the weighted sums of their corners,
   * folded one window at a time.
   * Returns: The reader of the region's corners, world metres, on the displayed
   * bones of a film second, with the windows open there, each with a load, at
   * least one positive.
   */
  function prepareRegion(): (
    bones: IAutoMovieResolvedBones,
    open: readonly IOpen[],
    t: number,
  ) => IAutoMovieVector3[] {
    const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
      AutoMovieEngineMath.prepareConvexHull2D();
    return (
      bones: IAutoMovieResolvedBones,
      open: readonly IOpen[],
      t: number,
    ): IAutoMovieVector3[] => {
      const total: number = open.reduce(
        (sum: number, o: IOpen): number => sum + o.window.contact.load!,
        0,
      );
      let sum: IAutoMovieVector3[] = [{ x: 0, y: 0, z: 0 }];
      for (const { window: w, patch, support } of open) {
        const share: number = w.contact.load! / total;
        if (share === 0) continue;
        const corners: IAutoMovieVector3[] = patch(bones, support?.(t));
        const next: IAutoMovieVector3[] = [];
        for (const s of sum)
          for (const c of corners)
            next.push({
              x: s.x + share * c.x,
              y: s.y + share * c.y,
              z: s.z + share * c.z,
            });
        sum = next.length >= 3 ? hullOf(next) : next;
      }
      return sum;
    };
  }
}
