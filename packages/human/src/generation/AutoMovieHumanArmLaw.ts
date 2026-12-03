import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieHumanArmBones,
  IAutoMovieHumanArmLaw,
  IAutoMovieHumanArmLawInputs,
  IAutoMovieHumanArmPiece,
  IAutoMovieHumanArmPrior,
  IAutoMovieHumanArmScye,
  IAutoMovieHumanHandForm,
  IAutoMovieHumanHandScales,
  IAutoMovieHumanLimbRootStrip,
} from "@automovie/interface";

import { AutoMovieHumanLoftStations } from "../lofting/AutoMovieHumanLoftStations";
import { AutoMovieHumanArmPrior } from "./AutoMovieHumanArmPrior";
import { AutoMovieHumanLimbRootStrip } from "./AutoMovieHumanLimbRootStrip";
import { AutoMovieHumanHandHeel } from "./AutoMovieHumanHandHeel";
import { AutoMovieHumanHandMap } from "./AutoMovieHumanHandMap";
import { AutoMovieHumanHandVector } from "./AutoMovieHumanHandVector";
import { AutoMovieHumanArmAxis } from "./AutoMovieHumanArmAxis";
import { AutoMovieHumanArmBones } from "./AutoMovieHumanArmBones";
import { AutoMovieHumanArmGirth } from "./AutoMovieHumanArmGirth";
import { AutoMovieHumanArmGuides } from "./AutoMovieHumanArmGuides";
import { AutoMovieHumanArmPieces } from "./AutoMovieHumanArmPieces";
import { AutoMovieHumanArmTube } from "./AutoMovieHumanArmTube";
import { AutoMovieEngineSolidVector } from "@automovie/engine";
import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieHumanMonotoneCubic } from "../lofting/AutoMovieHumanMonotoneCubic";
import { AutoMovieEngineEnvelope } from "@automovie/engine";

/**
 * The arm's law of one side: its bones, walk and tube from the arm's pieces,
 * and the family of section planes the chain is cut by.
 *
 * The bones stand on the glenohumeral centre at their published definitions
 * (`AutoMovieHumanArmBones`), the walk on the bones turns at the elbow over a
 * length scaled by the elbow's radius (`AutoMovieHumanArmAxis`), and the tube
 * about the walk is the spans' guides, sectors and girth knots
 * (`AutoMovieHumanArmPieces`, `AutoMovieHumanArmGuides`, `AutoMovieHumanArmGirth`,
 * `AutoMovieHumanArmTube`), each girth input honoured at its site. The parameter
 * is the hand's station `-a` up to the wrist crease, where the hand's heel
 * piece takes over (`AutoMovieHumanHandHeel`), and past it the walk's distance
 * back toward the shoulder, so it rises from the hand to the shoulder; the
 * planes turn from the hand's axis onto the forearm's over `WRIST_TURN`. The
 * arm's own square sections end one scye radius down the walk from the trunk's
 * level ring, and the root strip (`AutoMovieHumanLimbRootStrip`) carries the
 * skin from there to the ring, its parameter running on as the strip's mean
 * chord.
 */
export namespace AutoMovieHumanArmLaw {
  /** Length of the walk past the wrist, world mm: beyond the heel's last cut. */
  const RUN_ON: number = 120;

  /** Length past the heel's join over which the sections turn from the hand's axis onto the forearm's, world mm. */
  const WRIST_TURN: number = 50;

  /**
   * Half the walk length over which the tube's jet is read at the arm's last
   * own section, world mm: half the widest layer spacing, so the root strip
   * arrives with the curvature the arm's own layers carry there.
   */
  const JET_READ: number = AutoMovieHumanLoftStations.BODY_PITCH_MM / 2;

  /** Phases averaged for the centre of the section at the wrist crease. */
  const CREASE_PHASES: number = 256;

  /** Phases of a tape's section across the forearm. */
  const GIRTH_PHASES: number = 256;

  /** Distance off its plane at which a cut is settled, world mm: far under the 0.05 mm step the layers' slopes are read over. */
  const CUT_TOLERANCE: number = 1e-6;

  /** Most secant steps of a cut before it bisects its bracket instead. */
  const CUT_STEPS: number = 12;

  /** Length of a cut's first secant step along the walk, world mm. */
  const CUT_PROBE: number = 1;

  /** Halvings of a bracket: the walk's 600 mm to under a micrometre. */
  const BISECTIONS: number = 40;

  /**
   * The glenohumeral centre the bones stand on: the given centre, moved so the
   * elbow centre stands at a skeleton's elbow when one is given, the bones'
   * lengths and directions kept. Two calls that place the bones alike build
   * the same law.
   *
   * @param centre The glenohumeral centre.
   * @param inputs Lengths.
   * @param elbow The skeleton's elbow, if any.
   * @returns The placed centre.
   */
  export function centreOf(
    centre: AutoMovieVector3Tuple,
    inputs: IAutoMovieHumanArmLawInputs.IInputs,
    elbow?: AutoMovieVector3Tuple,
  ): AutoMovieVector3Tuple {
    if (elbow === undefined) return centre;
    const prior: IAutoMovieHumanArmPrior.IArm =
      AutoMovieHumanArmPrior.PRIOR.arm;
    const placed: IAutoMovieHumanArmBones.IBones = AutoMovieHumanArmBones.place(
      centre,
      direction(prior.upper),
      direction(prior.lower),
      inputs.upper,
      inputs.lower,
      inputs.acromionProjection,
    );
    const shift: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      elbow,
      placed.elbow,
    );

    return [centre[0] + shift[0], centre[1] + shift[1], centre[2] + shift[2]];
  }

  /**
   * A bind bone direction of the prior as a unit vector.
   *
   * @param v The direction's three numbers.
   * @returns The unit direction.
   */
  function direction(v: readonly number[]): AutoMovieVector3Tuple {
    return AutoMovieEngineVector3.normalizeTuple([v[0]!, v[1]!, v[2]!]);
  }

  /**
   * The law of one side, left frame.
   *
   * @param ring The arm's scye on the trunk.
   * @param inputs Lengths and tapes.
   * @param shape The hand form.
   * @param centre The glenohumeral centre, where the bones start.
   * @param elbow The skeleton's elbow; the bones are moved so the elbow centre stands there. Absent, they stand on the centre.
   * @returns The laws for successive hand scales on this placed arm.
   */
  export function prepare(
    ring: IAutoMovieHumanArmScye.IRing,
    inputs: IAutoMovieHumanArmLawInputs.IInputs,
    shape: IAutoMovieHumanHandForm,
    centre: AutoMovieVector3Tuple,
    elbow?: AutoMovieVector3Tuple,
  ): (hand: IAutoMovieHumanHandScales) => IAutoMovieHumanArmLaw {
    const prior: IAutoMovieHumanArmPrior.IArm =
      AutoMovieHumanArmPrior.PRIOR.arm;
    if (
      inputs.upper <= 0 ||
      inputs.lower <= 0 ||
      inputs.bicep <= 0 ||
      inputs.elbow <= 0 ||
      inputs.forearm <= 0 ||
      inputs.wrist <= 0
    )
      throw new Error("An arm needs positive lengths and tapes");

    // The bones from the placed glenohumeral centre, their lengths and directions kept.
    const at: AutoMovieVector3Tuple = centreOf(centre, inputs, elbow);
    const bones: IAutoMovieHumanArmBones.IBones = AutoMovieHumanArmBones.place(
      at,
      direction(prior.upper),
      direction(prior.lower),
      inputs.upper,
      inputs.lower,
      inputs.acromionProjection,
    );

    // The walk on the bones and the tube of the spans about it.
    const soft: number =
      (prior.softness * inputs.elbow) / AutoMovieHumanHandVector.TWO_PI;
    const axis: IAutoMovieHumanArmAxis.IAxis = AutoMovieHumanArmAxis.walk(
      bones,
      soft,
    );
    const pieceInputs: IAutoMovieHumanArmPiece.IInputs =
      AutoMovieHumanArmPieces.inputs(bones, axis, {
        bicep: inputs.bicep,
        elbow: inputs.elbow,
        forearm: inputs.forearm,
        wrist: inputs.wrist,
      });
    const pieces: IAutoMovieHumanArmPiece[] =
      AutoMovieHumanArmPieces.build(pieceInputs);
    const knots: AutoMovieHumanArmGirth.IPreparedKnots =
      AutoMovieHumanArmGirth.prepareKnots(pieces);
    const fitTube = AutoMovieHumanArmTube.prepare(
      axis,
      AutoMovieHumanArmGuides.prepareShape(pieces),
      [],
      knots.start,
      knots.end,
    );
    const stylion: number = axis.fore(pieceInputs.stylion);
    const geometry: IGeometry = {
      prior,
      bones,
      axis,
      stylion,
      end: stylion + RUN_ON * inputs.scale,
    };
    return (hand: IAutoMovieHumanHandScales): IAutoMovieHumanArmLaw =>
      build(
        ring,
        inputs,
        { ...hand },
        shape,
        geometry,
        fitTube(
          AutoMovieHumanMonotoneCubic.prepareInterpolate(
            knots.atWrist(inputs.wrist * hand.wrist),
          ),
        ),
      );
  }

  interface IGeometry {
    prior: IAutoMovieHumanArmPrior.IArm;
    bones: IAutoMovieHumanArmBones.IBones;
    axis: IAutoMovieHumanArmAxis.IAxis;
    stylion: number;
    end: number;
  }

  function build(
    ring: IAutoMovieHumanArmScye.IRing,
    inputs: IAutoMovieHumanArmLawInputs.IInputs,
    hand: IAutoMovieHumanHandScales,
    shape: IAutoMovieHumanHandForm,
    { prior, bones, axis, stylion, end }: IGeometry,
    tube: AutoMovieHumanArmTube.ITube,
  ): IAutoMovieHumanArmLaw {

    // A plane's cut: the tube passes through it along the walk at any phase.
    // Secant steps from a walk length on or near the plane, where the walk
    // itself crosses it, settle in a few reads of the tube; where they leave
    // the walk or do not settle, the bracket from the shoulder to the run-on
    // is bisected.
    const low: number = -ring.radius * 2;
    const tolerance: number = CUT_TOLERANCE * inputs.scale;

    // A section tilted up to level cuts the tube no further along the walk
    // from where the walk crosses its plane than the scye's diameter, so a
    // secant root beyond that is another crossing of a bent tube.
    const reach: number = 2 * ring.radius;
    function off(
      s: number,
      point: AutoMovieVector3Tuple,
      normal: AutoMovieVector3Tuple,
      surface: (s: number) => AutoMovieVector3Tuple,
    ): number {
      return AutoMovieEngineSolidVector.dot(
        AutoMovieEngineSolidVector.sub(surface(s), point),
        normal,
      );
    }
    function cut(
      point: AutoMovieVector3Tuple,
      normal: AutoMovieVector3Tuple,
      theta: number,
      guess: number,
    ): AutoMovieVector3Tuple {
      const surface = tube.preparePhase(theta);
      let s0: number = guess;
      let f0: number = off(s0, point, normal, surface);
      let s1: number = guess + CUT_PROBE * inputs.scale;
      let f1: number = off(s1, point, normal, surface);
      for (
        let i: number = 0;
        i < CUT_STEPS && Math.abs(f1) > tolerance && f1 !== f0;
        i++
      ) {
        const s2: number = s1 - (f1 * (s1 - s0)) / (f1 - f0);
        s0 = s1;
        f0 = f1;
        s1 = s2;
        f1 = off(s1, point, normal, surface);
      }
      if (
        Math.abs(f1) <= tolerance &&
        Math.abs(s1 - guess) <= reach &&
        s1 >= low &&
        s1 <= end
      )
        return surface(s1);

      let lo: number = low;
      let hi: number = end;
      for (let i: number = 0; i < BISECTIONS; i++) {
        const mid: number = (lo + hi) / 2;
        if (off(mid, point, normal, surface) > 0) lo = mid;
        else hi = mid;
      }
      return surface((lo + hi) / 2);
    }
    const wrist: AutoMovieVector3Tuple = axis.at(stylion);
    function angle(t: number): number {
      return prior.phase + prior.sense * t;
    }

    // The walk's distance at which it crosses a plane.
    function crossing(
      point: AutoMovieVector3Tuple,
      normal: AutoMovieVector3Tuple,
    ): number {
      let lo: number = 0;
      let hi: number = end;
      for (let i: number = 0; i < BISECTIONS; i++) {
        const mid: number = (lo + hi) / 2;
        if (
          AutoMovieEngineSolidVector.dot(
            AutoMovieEngineSolidVector.sub(axis.at(mid), point),
            normal,
          ) > 0
        )
          lo = mid;
        else hi = mid;
      }
      return (lo + hi) / 2;
    }

    // The hand's map: the centre of the form's section at the crease stands on
    // the tube's wrist, so the heel grows out of the forearm about its own axis
    // whatever the hand's scales.
    const handPrior: IAutoMovieHumanArmPrior.IHandPrior =
      AutoMovieHumanArmPrior.PRIOR.hand;
    const origin: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
      wrist,
      AutoMovieHumanHandMap.handPoint(shape.creaseCentre, hand, [0, 0, 0]),
    );
    const square: AutoMovieVector3Tuple = [
      -handPrior.along[0],
      -handPrior.along[1],
      -handPrior.along[2],
    ];
    function map(q: readonly [number, number, number]): AutoMovieVector3Tuple {
      return AutoMovieHumanHandMap.handPoint(q, hand, origin);
    }
    const creaseAt: number = handPrior.crease;

    // Above the crease the planes leave the hand's axis and follow the walk.
    const join: number = -creaseAt;
    const joinWalk: number = crossing(map([creaseAt, 0, 0]), square);
    const heel = AutoMovieHumanHandHeel.prepareHeel({
      form: shape,
      map,
      prepareBone: (
        a: number,
        anchor: AutoMovieVector3Tuple,
      ): ((t: number) => AutoMovieVector3Tuple) => {
        const walk: number =
          a === creaseAt ? joinWalk : crossing(anchor, square);
        return (t: number): AutoMovieVector3Tuple =>
          cut(anchor, square, angle(t), walk);
      },
    });
    function walkOf(q: number): number {
      return joinWalk - (q - join);
    }

    // The arm's own sections stop one scye radius down the walk from where it
    // crosses the ring's lowest point, square to the walk; from there the
    // root strip (`AutoMovieHumanLimbRootStrip`) joins them to the trunk's
    // ring, copying the trunk's jet down across the ring and the arm's own
    // jet at its last section, with no fade of either piece. The ring is not
    // level: its arm arc dips on the lateral side, and an own section placed
    // under the ring's mean height stood above that side, where the strip
    // folded back up into a lip.
    const lowest: number = Math.min(
      ...ring.points.map((p: AutoMovieVector3Tuple): number => p[1]),
    );
    const ownWalk: number = crossing([0, lowest, 0], [0, 1, 0]) + ring.radius;
    const qOwn: number = join + (joinWalk - ownWalk);
    const phases: number[] = Array.from(
      { length: prior.order },
      (_: unknown, m: number): number =>
        (AutoMovieHumanHandVector.TWO_PI * m) / prior.order,
    );
    const ownJet = AutoMovieHumanLimbRootStrip.prepareJet(
      tube.prepareStation,
      ownWalk,
      JET_READ * inputs.scale,
    );
    const ends: IAutoMovieHumanLimbRootStrip.IJet[] = phases.map(
      (t: number): IAutoMovieHumanLimbRootStrip.IJet => ownJet(angle(t)),
    );
    const starts: IAutoMovieHumanLimbRootStrip.IJet[] = ends.map(
      (
        e: IAutoMovieHumanLimbRootStrip.IJet,
      ): IAutoMovieHumanLimbRootStrip.IJet =>
        AutoMovieHumanLimbRootStrip.under(ring.centre, ring.jets, e.point),
    );

    // The strip's parameter runs as its mean chord, so its layers are spaced
    // in millimetres like the tube's: w is 1 at the arm's own section, 0 at
    // the ring.
    const chord: number = AutoMovieHumanHandVector.mean(
      starts.map(
        (
          c: IAutoMovieHumanLimbRootStrip.IJet,
          m: number,
        ): AutoMovieVector3Tuple => [
          AutoMovieEngineSolidVector.norm(
            AutoMovieEngineSolidVector.sub(ends[m]!.point, c.point),
          ),
          0,
          0,
        ],
      ),
      0,
    );
    const strip: IAutoMovieHumanLimbRootStrip.IStrip =
      AutoMovieHumanLimbRootStrip.strip({ start: starts, end: ends });

    // The strip's layer planes turn from the ring's level plane to the arm's
    // square plane by the quintic smoothstep, with no step in their slope or
    // curvature at either end.
    const level: AutoMovieVector3Tuple = [0, 1, 0];
    const smooth = AutoMovieEngineEnvelope.prepareSmooth();
    const smoother = AutoMovieEngineEnvelope.prepareSmoother();
    const squareOwn: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
      axis.heading(ownWalk),
      -1,
    );
    function stripNormal(w: number): AutoMovieVector3Tuple {
      const x: number = smoother(w);
      return AutoMovieEngineVector3.normalizeTuple([
        level[0] + x * (squareOwn[0] - level[0]),
        level[1] + x * (squareOwn[1] - level[1]),
        level[2] + x * (squareOwn[2] - level[2]),
      ]);
    }
    const qTop: number = qOwn + chord;
    function wOf(q: number): number {
      return (qTop - q) / chord;
    }
    function normal(q: number): AutoMovieVector3Tuple {
      if (q <= join) return square;
      if (q > qOwn) return stripNormal(wOf(q));
      const s: number = walkOf(q);
      const bone: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
        axis.heading(s),
        -1,
      );
      const w: number = smooth((q - join) / (WRIST_TURN * inputs.scale));
      return AutoMovieEngineVector3.normalizeTuple([
        square[0] + w * (bone[0] - square[0]),
        square[1] + w * (bone[1] - square[1]),
        square[2] + w * (bone[2] - square[2]),
      ]);
    }
    function prepareSection(q: number): IAutoMovieHumanArmLaw.ISection {
      if (q <= join)
        return q === join ? crease : { ...heel(-q), normal: square };
      if (q > qOwn) {
        const w: number = wOf(q);
        const ring: AutoMovieVector3Tuple[] = strip.ring(w);
        return {
          anchor: [
            AutoMovieHumanHandVector.mean(ring, 0),
            AutoMovieHumanHandVector.mean(ring, 1),
            AutoMovieHumanHandVector.mean(ring, 2),
          ],
          normal: stripNormal(w),
          point: (t: number): AutoMovieVector3Tuple =>
            ring[
              ((Math.round((t / AutoMovieHumanHandVector.TWO_PI) * prior.order) %
                prior.order) +
                prior.order) %
                prior.order
            ]!,
        };
      }
      const walk: number = walkOf(q);
      const anchor: AutoMovieVector3Tuple = axis.at(walk);
      const n: AutoMovieVector3Tuple = normal(q);
      return {
        anchor,
        normal: n,
        point: (t: number): AutoMovieVector3Tuple =>
          cut(anchor, n, angle(t), walk),
      };
    }

    // Layers: the heel's own stations in the hand, the arm's own from the join
    // up to its last square section, then the strip's up to the ring, each in
    // equal steps no wider than `LAYER_STEP`.
    const layers: number[] = prior.heel
      .filter((a: number): boolean => a > creaseAt)
      .map((a: number): number => -a)
      .sort((p: number, q: number): number => p - q);
    const steps: number = Math.max(
      1,
      Math.ceil(
        (qOwn - join) /
          (AutoMovieHumanLoftStations.BODY_PITCH_MM * inputs.scale),
      ),
    );
    for (let i: number = 1; i <= steps; i++)
      layers.push(join + ((qOwn - join) * i) / steps);
    const rootSteps: number = Math.max(
      1,
      Math.ceil(
        chord / (AutoMovieHumanLoftStations.BODY_PITCH_MM * inputs.scale),
      ),
    );
    for (let i: number = 1; i <= rootSteps; i++)
      layers.push(qOwn + (chord * i) / rootSteps);

    const crease: IAutoMovieHumanArmLaw.ISection = {
      ...heel(creaseAt),
      normal: square,
    };
    const creaseRing: AutoMovieVector3Tuple[] = Array.from(
      { length: CREASE_PHASES },
      (_: unknown, i: number): AutoMovieVector3Tuple =>
        crease.point((AutoMovieHumanHandVector.TWO_PI * i) / CREASE_PHASES),
    );

    // A section of the tube by a plane: its hull's perimeter, the tape.
    function girth(
      at: AutoMovieVector3Tuple,
      n: AutoMovieVector3Tuple,
    ): number {
      const u: AutoMovieVector3Tuple = AutoMovieHumanHandVector.across(
        [1, 0, 0],
        n,
      );
      const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(n, u);
      const walk: number = crossing(at, n);
      return AutoMovieHumanHandVector.hull(
        Array.from(
          { length: GIRTH_PHASES },
          (_: unknown, i: number): [number, number] => {
            const p: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(
              cut(
                at,
                n,
                (AutoMovieHumanHandVector.TWO_PI * i) / GIRTH_PHASES,
                walk,
              ),
              at,
            );
            return [
              AutoMovieEngineSolidVector.dot(p, u),
              AutoMovieEngineSolidVector.dot(p, v),
            ];
          },
        ),
      );
    }

    return {
      wrist: origin,
      elbow: bones.elbow,
      crease: [
        AutoMovieHumanHandVector.mean(creaseRing, 0),
        AutoMovieHumanHandVector.mean(creaseRing, 1),
        AutoMovieHumanHandVector.mean(creaseRing, 2),
      ],
      layers,
      normal,
      prepareSection,
      girth,
    };
  }
}
