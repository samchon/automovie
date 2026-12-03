import { AutoMovieEngineKeyframeSearch } from "../math/AutoMovieEngineKeyframeSearch";
import type { AutoMovieEnginePhysicalBalanceTypes } from "./AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalIcpController } from "./AutoMovieEnginePhysicalIcpController";
import { AutoMovieEnginePhysicalIcpPlanner } from "./AutoMovieEnginePhysicalIcpPlanner";
import {
  AutoMovieEnginePhysicalIcpPlannerTools,
} from "./AutoMovieEnginePhysicalIcpPlannerTools";
import {
  AutoMovieEnginePhysicalPlanarPolygon,
} from "./AutoMovieEnginePhysicalPlanarPolygon";
import {
  AutoMovieEnginePhysicalSupportSpanContacts,
} from "./AutoMovieEnginePhysicalSupportSpanContacts";

/**
 * The closed forms a disturbance response is laid from
 * (`preparePhysicalDisturbanceSpan`): the plans' capture-point forms, their
 * values and the centre of mass's response to them, and the floor frame.
 */
export namespace AutoMovieEnginePhysicalDisturbanceForm {
  /** One planted foot of a disturbance span, as the span prepares it. */
  export type Foot =
    AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanFoot;

  /**
   * Zulu's walking timing the response is laid with: its default swing time
   * (`ZuluWalkingControllerParameters` l.709-712), which IHMC 201903 gives a
   * swing out of a double-support fall (`WalkingSingleSupportState` l.206-216);
   * its controller's period (`ZuluRobotModel.DEFAULT_CONTROL_DT` l.68), over
   * which the push recovery's windows count and the program's active constraint
   * is taken again; and the shortest swing out of a fall
   * (`WalkingSingleSupportState.hasMinimumTimePassed` l.412-413).
   */
  export const ZULU: Readonly<IZulu> = {
    swingTime: 0.6,
    controlDt: 0.003,
    minimumSwingTime: 0.15,
  };

  /** A capture point and centre of mass at an instant. */
  export interface IState {
    /** The capture point. */
    xi: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The centre of mass. */
    c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /**
   * One closed form of a plan's capture point from a start time: q + r e^(omega
   * (t - start)), or a0 + a1 u + a2 u^2 + a3 u^3 with u = t - start.
   */
  export type IForm = IFormExp | IFormPoly;

  /** A plan's capture point as consecutive closed forms, each until the next. */
  export type IReference = readonly IForm[];

  /** One closed-form piece of the response. */
  export interface IPiece {
    /** When it starts, local seconds. */
    start: number;

    /** When it ends, local seconds. */
    end: number;

    /** The walking state. */
    phase: AutoMovieEnginePhysicalBalanceTypes.IPrepareDisturbanceSpanSample["phase"];

    /** Whether the pivot is held on the support. */
    saturated: boolean;

    /** The capture point's base form: the plan's, or the held pivot's. */
    form: IForm;

    /** The error's terms, b e^(-rate (t - start)). */
    errors: readonly IPieceError[];

    /** The centre of mass at the start. */
    c0: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The world-aligned frame the support's polygons use. */
  export const WORLD: AutoMovieEnginePhysicalPlanarPolygon.IFrame = {
    origin: { x: 0, z: 0 },
    forward: { x: 0, z: 1 },
  };

  /** A floor point in the support's world-aligned frame. */
  export const toLocal: (
    p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint =
    AutoMovieEnginePhysicalPlanarPolygon.prepareLocal(WORLD);

  /** A point of the world-aligned frame on the floor. */
  export const toWorld: (
    p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
    AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(WORLD);

  /** A foot's outline on the floor. */
  export function outline(foot: Foot): AutoMovieEnginePhysicalIcpPlannerTools.IFloor[] {
    const world: (
      p: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor =
      AutoMovieEnginePhysicalPlanarPolygon.prepareWorld(foot.frame);
    return foot.polygon.map(
      (p: AutoMovieEnginePhysicalPlanarPolygon.IPoint): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
        world(p),
    );
  }

  /** A foot as a planted contact: its outline's points on the floor. */
  export function contact(foot: Foot): AutoMovieEnginePhysicalSupportSpanContacts.IContact {
    return { bone: foot.bone, points: outline(foot) };
  }

  /** A + k b. */
  export function add(
    a: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    k: number = 1,
  ): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return { x: a.x + k * b.x, z: a.z + k * b.z };
  }

  /** K p. */
  export function scaled(p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor, k: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    return { x: p.x * k, z: p.z * k };
  }

  /** A capture point at rest at a point from a time. */
  export function constant(start: number, p: AutoMovieEnginePhysicalIcpPlannerTools.IFloor): IForm[] {
    return [{ kind: "exp", start, q: p, r: { x: 0, z: 0 } }];
  }

  /**
   * A cubic over a duration from one point and rate to another
   * (`AutoMovieEnginePhysicalIcpPlannerTools.prepareCubic`), then the final
   * point at rest.
   */
  export function cubic(
    start: number,
    duration: number,
    from: AutoMovieEnginePhysicalIcpPlannerTools.IState,
    to: AutoMovieEnginePhysicalIcpPlannerTools.IState,
  ): IForm[] {
    if (duration <= 0) return constant(start, to.position);
    const T: number = duration;
    function axis(
      z0: number,
      v0: number,
      z1: number,
      v1: number,
    ): [number, number, number, number] {
      return [
        z0,
        v0,
        (3 * (z1 - z0)) / (T * T) - (2 * v0 + v1) / T,
        (2 * (z0 - z1)) / (T * T * T) + (v0 + v1) / (T * T),
      ];
    }
    const x: [number, number, number, number] = axis(
      from.position.x,
      from.velocity.x,
      to.position.x,
      to.velocity.x,
    );
    const z: [number, number, number, number] = axis(
      from.position.z,
      from.velocity.z,
      to.position.z,
      to.velocity.z,
    );
    return [
      {
        kind: "poly",
        start,
        a: [
          { x: x[0], z: z[0] },
          { x: x[1], z: z[1] },
          { x: x[2], z: z[2] },
          { x: x[3], z: z[3] },
        ],
      },
      ...constant(start + T, to.position),
    ];
  }

  /**
   * A single-support plan on its own soles as closed forms: the divergence from
   * the entry pivot, the cubic across the pivot switch, and the divergence from
   * the exit pivot after (`AutoMovieEnginePhysicalIcpPlannerSegments`), its
   * world copies being its sole copies on the soles it was made on.
   */
  export function segmented(
    start: number,
    plan: AutoMovieEnginePhysicalIcpPlanner.ISinglePlan,
  ): IReference {
    const s = plan.segments;
    const w = s.world;
    return [
      {
        kind: "exp",
        start,
        q: w.initialCmp,
        r: add(w.initialIcp, w.initialCmp, -1),
      },
      ...cubic(
        start + s.startOfSpline,
        s.endOfSpline - s.startOfSpline,
        w.start,
        w.end,
      ).slice(0, 1),
      {
        kind: "exp",
        start: start + s.endOfSpline,
        q: w.finalCmp,
        r: add(w.end.position, w.finalCmp, -1),
      },
    ];
  }

  /**
   * A double-support plan's cubic on fixed soles: its ends carried to where
   * their frames are (`AutoMovieEnginePhysicalIcpPlanner`), then its final
   * point at rest.
   */
  export function transfer(
    start: number,
    plan: AutoMovieEnginePhysicalIcpPlanner.ITransferPlan,
    soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  ): IReference {
    const middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame = AutoMovieEnginePhysicalIcpPlannerTools.midFeet(
      soles.left,
      soles.right,
      plan.fallback,
    );
    return cubic(
      start,
      plan.cubicDuration,
      AutoMovieEnginePhysicalIcpPlannerTools.prepareDetach(
        attached(plan.initial.frame, middle, soles),
      )(plan.initial.state),
      AutoMovieEnginePhysicalIcpPlannerTools.prepareDetach(
        attached(plan.final.frame, middle, soles),
      )(plan.final.state),
    );
  }

  /** The reader of the form of a reference in force at a time. */
  export function prepareFormAt(reference: IReference): (t: number) => IForm {
    const index: (t: number) => number = prepareFormIndex(reference);
    return (t: number): IForm => reference[index(t)]!;
  }

  /** The reader of a form's capture point and rate at a time. */
  export function prepareValue(
    form: IForm,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    const { start }: IForm = form;
    if (form.kind === "exp") {
      const { q, r }: IFormExp = form;
      return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
        const grow: number = Math.exp(omega * (t - start));
        return {
          position: add(q, r, grow),
          velocity: scaled(r, omega * grow),
        };
      };
    }
    const [a0, a1, a2, a3] = form.a;
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
      const u: number = t - start;
      return {
        position: {
          x: a0.x + u * (a1.x + u * (a2.x + u * a3.x)),
          z: a0.z + u * (a1.z + u * (a2.z + u * a3.z)),
        },
        velocity: {
          x: a1.x + u * (2 * a2.x + 3 * u * a3.x),
          z: a1.z + u * (2 * a2.z + 3 * u * a3.z),
        },
      };
    };
  }

  /** The reader of a reference's capture point and rate at a time. */
  export function prepareEvaluate(
    reference: IReference,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    const values: readonly ((
      t: number,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IState)[] = reference.map(
      (form: IForm) => prepareValue(form, omega),
    );
    const index: (t: number) => number = prepareFormIndex(reference);
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState =>
      values[index(t)]!(t);
  }

  /**
   * The reader of a form's particular centre of mass under c' = omega (xi - c):
   * the constant pivot's, q + r / 2 e^(omega u)
   * (`integrateCoMPositionWithConstantCMP`), or the cubic's
   * (`integrateCoMPositionOverPolynomial` l.355-370).
   */
  export function prepareParticular(
    form: IForm,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    const { start }: IForm = form;
    if (form.kind === "exp") {
      const { q, r }: IFormExp = form;
      return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor =>
        add(q, r, Math.exp(omega * (t - start)) / 2);
    }
    const [a0, a1, a2, a3] = form.a;
    function axis(
      c0: number,
      c1: number,
      c2: number,
      c3: number,
    ): (u: number) => number {
      const b2: number = c2 - (3 * c3) / omega;
      const b1: number = c1 - (2 * c2) / omega + (6 * c3) / (omega * omega);
      const b0: number =
        c0 -
        c1 / omega +
        (2 * c2) / (omega * omega) -
        (6 * c3) / (omega * omega * omega);
      return (u: number): number => c3 * u * u * u + b2 * u * u + b1 * u + b0;
    }
    const x: (u: number) => number = axis(a0.x, a1.x, a2.x, a3.x);
    const z: (u: number) => number = axis(a0.z, a1.z, a2.z, a3.z);
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
      const u: number = t - start;
      return { x: x(u), z: z(u) };
    };
  }

  /** The reader of a piece's capture point and rate at a time. */
  export function prepareCapture(
    piece: IPiece,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IState {
    const value: (
      t: number,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IState = prepareValue(
      piece.form,
      omega,
    );
    const { start, errors }: IPiece = piece;
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IState => {
      const base: AutoMovieEnginePhysicalIcpPlannerTools.IState = value(t);
      const u: number = t - start;
      let position: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = base.position;
      let velocity: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = base.velocity;
      for (const error of errors) {
        const decay: number = Math.exp(-error.rate * u);
        position = add(position, error.b, decay);
        velocity = add(velocity, error.b, -error.rate * decay);
      }
      return { position, velocity };
    };
  }

  /**
   * The reader of a piece's centre of mass at a time, its homogeneous term from
   * c0.
   */
  export function prepareCenter(
    piece: IPiece,
    omega: number,
  ): (t: number) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
    const particular: (
      t: number,
    ) => AutoMovieEnginePhysicalIcpPlannerTools.IFloor = prepareParticular(
      piece.form,
      omega,
    );
    const { start }: IPiece = piece;
    const errors: readonly ICenterError[] = piece.errors.map(
      (error: IPieceError): ICenterError => ({
        b: error.b,
        rate: error.rate,
        gain: omega / (omega - error.rate),
      }),
    );
    function at(u: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor {
      let c: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = particular(
        start + u,
      );
      for (const error of errors)
        c = add(c, error.b, error.gain * Math.exp(-error.rate * u));
      return c;
    }
    const homogeneous: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = add(
      piece.c0,
      at(0),
      -1,
    );
    return (t: number): AutoMovieEnginePhysicalIcpPlannerTools.IFloor => {
      const u: number = t - start;
      return add(at(u), homogeneous, Math.exp(-omega * u));
    };
  }

  /** The error's split along and across the plan's motion, with their gains. */
  export function decompose(
    motion: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    error: AutoMovieEnginePhysicalIcpPlannerTools.IFloor,
    omega: number,
  ): IDecomposeResultItem[] {
    const length: number = Math.hypot(motion.x, motion.z);
    if (length <= AutoMovieEnginePhysicalIcpPlannerTools.EPSILON)
      return [{ b: error, rate: omega * AutoMovieEnginePhysicalIcpController.ZULU.kpOrthogonal, gain: AutoMovieEnginePhysicalIcpController.ZULU.kpOrthogonal }];
    const u: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = scaled(
      motion,
      1 / length,
    );
    const along: AutoMovieEnginePhysicalIcpPlannerTools.IFloor = scaled(
      u,
      error.x * u.x + error.z * u.z,
    );
    return [
      {
        b: along,
        rate: omega * AutoMovieEnginePhysicalIcpController.ZULU.kpParallel,
        gain: AutoMovieEnginePhysicalIcpController.ZULU.kpParallel,
      },
      {
        b: add(error, along, -1),
        rate: omega * AutoMovieEnginePhysicalIcpController.ZULU.kpOrthogonal,
        gain: AutoMovieEnginePhysicalIcpController.ZULU.kpOrthogonal,
      },
    ];
  }

  /** The reader of a form restarted at a time, its values unchanged. */
  export function prepareShift(
    form: IForm,
    omega: number,
  ): (start: number) => IForm {
    const { start: origin }: IForm = form;
    if (form.kind === "exp")
      return (start: number): IForm => ({
        ...form,
        start,
        r: scaled(form.r, Math.exp(omega * (start - origin))),
      });
    const [a0, a1, a2, a3] = form.a;
    function axis(
      u: number,
      c0: number,
      c1: number,
      c2: number,
      c3: number,
    ): [number, number, number, number] {
      return [
        c0 + u * (c1 + u * (c2 + u * c3)),
        c1 + u * (2 * c2 + 3 * u * c3),
        c2 + 3 * u * c3,
        c3,
      ];
    }
    return (start: number): IForm => {
      const u: number = start - origin;
      const x: [number, number, number, number] = axis(
        u,
        a0.x,
        a1.x,
        a2.x,
        a3.x,
      );
      const z: [number, number, number, number] = axis(
        u,
        a0.z,
        a1.z,
        a2.z,
        a3.z,
      );
      return {
        kind: "poly",
        start,
        a: [
          { x: x[0], z: z[0] },
          { x: x[1], z: z[1] },
          { x: x[2], z: z[2] },
          { x: x[3], z: z[3] },
        ],
      };
    };
  }

  /** The `ZULU`. */
  export interface IZulu {
    /** The default swing time, seconds. */
    swingTime: number;

    /** The controller's period, seconds. */
    controlDt: number;

    /** The shortest swing out of a fall, seconds. */
    minimumSwingTime: number;
  }

  /** The `kind: "exp"` variant of `IForm`: q + r e^(omega (t - start)). */
  export interface IFormExp {
    /** Discriminator of the divergent form about a constant pivot. */
    kind: "exp";

    /** When the form starts, local seconds. */
    start: number;

    /** The constant pivot. */
    q: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The capture point's offset from the pivot at the start. */
    r: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
  }

  /** The `kind: "poly"` variant of `IForm`: a cubic in u = t - start. */
  export interface IFormPoly {
    /** Discriminator of the cubic form. */
    kind: "poly";

    /** When the form starts, local seconds. */
    start: number;

    /** The cubic's coefficients a0 to a3, constant term first. */
    a: readonly [AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor, AutoMovieEnginePhysicalIcpPlannerTools.IFloor];
  }

  /** One element of `errors` of `IPiece`: b e^(-rate (t - start)). */
  export interface IPieceError {
    /** The error term at the piece's start. */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The term's decay rate, per second. */
    rate: number;
  }

  /** One element of the result of `decompose`. */
  export interface IDecomposeResultItem {
    /** The error's part along or across the plan's motion. */
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;

    /** The part's decay rate, omega times its gain, per second. */
    rate: number;

    /** Zulu's ICP gain for the part, parallel or orthogonal. */
    gain: number;
  }

  /*
   * The frame a double-support plan's end rides on.
   */
  function attached(
    attachment: AutoMovieEnginePhysicalIcpPlanner.IAttachment,
    middle: AutoMovieEnginePhysicalPlanarPolygon.IFrame,
    soles: AutoMovieEnginePhysicalIcpPlanner.ISoles,
  ): AutoMovieEnginePhysicalPlanarPolygon.IFrame {
    return attachment === "midFeet"
      ? middle
      : attachment === "left"
        ? soles.left
        : soles.right;
  }

  /*
   * The index of the form of a reference in force at a time.
   */
  function prepareFormIndex(reference: IReference): (t: number) => number {
    const after: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        reference.length,
        (index: number): number => reference[index]!.start,
      );
    return (t: number): number => Math.max(0, after(t) - 1);
  }

  interface ICenterError {
    b: AutoMovieEnginePhysicalIcpPlannerTools.IFloor;
    rate: number;
    gain: number;
  }
}
