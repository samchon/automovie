import type {
  IAutoMovieMotionHumanHandshake,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";

/** The vocabulary's mutual actions, for `AutoMovieMotionHumanChain.mutual`. */
export namespace AutoMovieMotionHumanMutual {
  /**
   * Two people shake hands; both perform `handshake`. The `outcome` is role
   * `one`'s part and `other` takes its complement: a `shake` on both, or for a
   * declined handshake `offer` and `refuse` the other way round.
   */
  export const handshake: IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanMutual.IHandshakeParams,
    IAutoMovieMotionHumanMutual.HandshakeRole
  > = {
    name: "handshake",
    roles: ["one", "other"],
    act: (
      role: IAutoMovieMotionHumanMutual.HandshakeRole,
      params: IAutoMovieMotionHumanMutual.IHandshakeParams,
      cast: Readonly<Record<IAutoMovieMotionHumanMutual.HandshakeRole, string>>,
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

  /** Two people slap palms; both perform `highFive`. */
  export const highFive: IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanMutual.IHighFiveParams,
    IAutoMovieMotionHumanMutual.HighFiveRole
  > = {
    name: "highFive",
    roles: ["one", "other"],
    act: (
      role: IAutoMovieMotionHumanMutual.HighFiveRole,
      params: IAutoMovieMotionHumanMutual.IHighFiveParams,
      cast: Readonly<Record<IAutoMovieMotionHumanMutual.HighFiveRole, string>>,
    ): IAutoMovieMotionHumanMutual.IAct => ({
      name: "highFive",
      params: { ...params, partner: cast[role === "one" ? "other" : "one"] },
    }),
  };

  /**
   * One person hands an object to another: the giver performs `handOver`, the
   * receiver `receive`.
   */
  export const handOver: IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanMutual.IHandOverParams,
    IAutoMovieMotionHumanMutual.HandOverRole
  > = {
    name: "handOver",
    roles: ["giver", "receiver"],
    act: (
      role: IAutoMovieMotionHumanMutual.HandOverRole,
      params: IAutoMovieMotionHumanMutual.IHandOverParams,
      cast: Readonly<Record<IAutoMovieMotionHumanMutual.HandOverRole, string>>,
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

  /**
   * One person kisses another: the kisser performs `kiss` on the partner's
   * region. A hand kiss presents the named hand and brings both roles to a
   * shared point. For other regions the kissed turns its gaze with `look`.
   */
  export const kiss: IAutoMovieMotionHumanMutual<IAutoMovieMotionHumanMutual.IKissParams, IAutoMovieMotionHumanMutual.KissRole> = {
    name: "kiss",
    roles: ["kisser", "kissed"],
    act: (
      role: IAutoMovieMotionHumanMutual.KissRole,
      params: IAutoMovieMotionHumanMutual.IKissParams,
      cast: Readonly<Record<IAutoMovieMotionHumanMutual.KissRole, string>>,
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

  /**
   * One person throws a ball to another, who catches it: the thrower performs
   * `throwObject` at the catcher's right palm with the ball it holds, and the
   * catcher `catchObject` of that throw, read through the joined anchor
   * (`${anchor}.thrower`), so the catch plans from the throw's own flight. The
   * join needs an anchor for that reason.
   */
  export const pass: IAutoMovieMotionHumanMutual<IAutoMovieMotionHumanMutual.IPassParams, IAutoMovieMotionHumanMutual.PassRole> = {
    name: "pass",
    roles: ["thrower", "catcher"],
    act: (
      role: IAutoMovieMotionHumanMutual.PassRole,
      params: IAutoMovieMotionHumanMutual.IPassParams,
      cast: Readonly<Record<IAutoMovieMotionHumanMutual.PassRole, string>>,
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
