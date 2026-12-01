import type {
  IAutoMovieMotionHumanCatchObject,
  IAutoMovieMotionHumanHandoverAction,
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanHighFive,
  IAutoMovieMotionHumanKiss,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanThrowObjectParams,
} from "@automovie/interface";

/** The vocabulary's mutual actions, for `AutoMovieMotionHumanChain.mutual`. */
export namespace AutoMovieMotionHumanMutual {
  /** The roles of a handshake: the first partner and the other. */
  export type HandshakeRole = "one" | "other";

  /**
   * A handshake's parameters: those of `handshake` without the `partner`, which
   * the cast names.
   */
  export type IHandshakeParams = Omit<
    IAutoMovieMotionHumanHandshake.IParams,
    "partner"
  >;

  /**
   * Two people shake hands; both perform `handshake`. The `outcome` is role
   * `one`'s part and `other` takes its complement: a `shake` on both, or for a
   * declined handshake `offer` and `refuse` the other way round.
   */
  export const handshake: IAutoMovieMotionHumanMutual<
    IHandshakeParams,
    HandshakeRole
  > = {
    name: "handshake",
    roles: ["one", "other"],
    act: (
      role: HandshakeRole,
      params: IHandshakeParams,
      cast: Readonly<Record<HandshakeRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "handshake",
      params: {
        ...params,
        ...(params.outcome === undefined || role === "one"
          ? {}
          : { outcome: COMPLEMENT[params.outcome] }),
        partner: cast[role === "one" ? "other" : "one"],
      },
    }),
  };

  /** The part a handshake's other partner takes for each part of the first. */
  const COMPLEMENT: Readonly<
    Record<
      IAutoMovieMotionHumanHandshake.Outcome,
      IAutoMovieMotionHumanHandshake.Outcome
    >
  > = { shake: "shake", offer: "refuse", refuse: "offer" };

  /** The roles of a high five: the first partner and the other. */
  export type HighFiveRole = "one" | "other";

  /**
   * A high five's parameters: those of `highFive` without the `partner`, which
   * the cast names.
   */
  export type IHighFiveParams = Omit<
    IAutoMovieMotionHumanHighFive.IParams,
    "partner"
  >;

  /** Two people slap palms; both perform `highFive`. */
  export const highFive: IAutoMovieMotionHumanMutual<
    IHighFiveParams,
    HighFiveRole
  > = {
    name: "highFive",
    roles: ["one", "other"],
    act: (
      role: HighFiveRole,
      params: IHighFiveParams,
      cast: Readonly<Record<HighFiveRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "highFive",
      params: { ...params, partner: cast[role === "one" ? "other" : "one"] },
    }),
  };

  /** The roles of a hand-over: the giver and the receiver. */
  export type HandOverRole = "giver" | "receiver";

  /**
   * A hand-over's parameters: those of `handOver` without the receiver `to`,
   * which the cast names.
   */
  export type IHandOverParams = Omit<
    IAutoMovieMotionHumanHandoverAction.IParams,
    "to"
  >;

  /**
   * One person hands an object to another: the giver performs `handOver`, the
   * receiver `receive`.
   */
  export const handOver: IAutoMovieMotionHumanMutual<
    IHandOverParams,
    HandOverRole
  > = {
    name: "handOver",
    roles: ["giver", "receiver"],
    act: (
      role: HandOverRole,
      params: IHandOverParams,
      cast: Readonly<Record<HandOverRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct =>
      role === "giver"
        ? { name: "handOver", params: { ...params, to: cast.receiver } }
        : {
            name: "receive",
            params: {
              prop: params.prop,
              handle: params.handle,
              partner: cast.giver,
              ...(params.mass === undefined ? {} : { mass: params.mass }),
              ...(params.outcome === undefined
                ? {}
                : { outcome: params.outcome }),
              ...(params.receiverHand === undefined
                ? {}
                : { hand: params.receiverHand }),
              ...(params.hand === undefined ? {} : { giverHand: params.hand }),
            },
          },
  };

  /** The roles of a kiss: the kisser and the kissed. */
  export type KissRole = "kisser" | "kissed";

  /**
   * A kiss's parameters: those of `kiss` without the `partner` and the
   * `handRole`, which the cast and the role set.
   */
  export type IKissParams = Omit<
    IAutoMovieMotionHumanKiss.IParams,
    "partner" | "handRole"
  >;

  /**
   * One person kisses another: the kisser performs `kiss` on the partner's
   * region. A hand kiss presents the named hand and brings both roles to a
   * shared point. For other regions the kissed turns its gaze with `look`.
   */
  export const kiss: IAutoMovieMotionHumanMutual<IKissParams, KissRole> = {
    name: "kiss",
    roles: ["kisser", "kissed"],
    act: (
      role: KissRole,
      params: IKissParams,
      cast: Readonly<Record<KissRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct =>
      params.region === "handBackLeft" || params.region === "handBackRight"
        ? {
            name: "kiss",
            params: {
              ...params,
              handRole: role === "kisser" ? "kisser" : "presenter",
              partner: role === "kisser" ? cast.kissed : cast.kisser,
            },
          }
        : role === "kisser"
          ? { name: "kiss", params: { ...params, partner: cast.kissed } }
          : {
              name: "look",
              params: {
                target: {
                  kind: "person",
                  subject: cast.kisser,
                  region: "face",
                },
              },
            },
  };

  /** The roles of a pass: the thrower and the catcher. */
  export type PassRole = "thrower" | "catcher";

  /**
   * A pass's parameters: the catch's, without the `partner` the anchor names,
   * and the throw's `style` and `manner`.
   */
  export type IPassParams = Omit<
    IAutoMovieMotionHumanCatchObject.IParams,
    "partner"
  > &
    Pick<IAutoMovieMotionHumanThrowObjectParams, "style" | "manner">;

  /**
   * One person throws a ball to another, who catches it: the thrower performs
   * `throwObject` at the catcher's right palm with the ball it holds, and the
   * catcher `catchObject` of that throw, read through the joined anchor
   * (`${anchor}.thrower`), so the catch plans from the throw's own flight. The
   * join needs an anchor for that reason.
   */
  export const pass: IAutoMovieMotionHumanMutual<IPassParams, PassRole> = {
    name: "pass",
    roles: ["thrower", "catcher"],
    act: (
      role: PassRole,
      params: IPassParams,
      cast: Readonly<Record<PassRole, string>>,
      anchor?: string,
    ): IAutoMovieMotionHumanMutual.IAct => {
      if (anchor === undefined)
        throw new Error(
          "a pass joins a catch to its throw by the anchor; give AutoMovieMotionHumanChain.mutual an anchor",
        );
      return role === "thrower"
        ? {
            name: "throwObject",
            params: {
              target: {
                kind: "person",
                subject: cast.catcher,
                region: params.hand === "left" ? "palmLeft" : "palmRight",
              },
              prop: params.ball,
              ...(params.style === undefined ? {} : { style: params.style }),
              ...(params.manner === undefined ? {} : { manner: params.manner }),
            },
          }
        : {
            name: "catchObject",
            params: {
              partner: `${anchor}.thrower`,
              ball: params.ball,
              ...(params.hands === undefined ? {} : { hands: params.hands }),
              ...(params.hand === undefined ? {} : { hand: params.hand }),
              ...(params.glove === undefined ? {} : { glove: params.glove }),
            },
          };
    },
  };
}
