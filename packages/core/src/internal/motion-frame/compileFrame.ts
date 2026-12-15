import type {
  IAutoMovieMotionFrameTargetSurfacePatch,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { AutoMovieCoreMotionFrame } from "../../motion/evaluation/AutoMovieCoreMotionFrame";
import type { FrameMode } from "./FrameMode";
import type { FrameTarget } from "./FrameTarget";
import type { IFrameBinding } from "./IFrameBinding";
import type { IFramePlan } from "./IFramePlan";
import type { IPreparedTurn } from "./IPreparedTurn";
import type { IReadFrame } from "./IReadFrame";
import type { IReadRate } from "./IReadRate";
import type { IRegisterFrame } from "./IRegisterFrame";
import { bindFrame } from "./bindFrame";
import { bindLeaf } from "./bindLeaf";
import { captureBinding } from "./captureBinding";
import { copyTransform } from "./copyTransform";
import { mirrorHalfTurn } from "./mirrorHalfTurn";
import { prepareMotionFrameSurfaceNearest } from "./motion-frame-surface-patch/prepareMotionFrameSurfaceNearest";
import { prepareMotionFrameSurfaceOffset } from "./motion-frame-surface-patch/prepareMotionFrameSurfaceOffset";
import { prepareCompose } from "./prepareCompose";
import { prepareTurnAngle } from "./prepareTurnAngle";
import { reflect } from "./reflect";
import { reflectSample } from "./reflectSample";
import { sameRotation } from "./sameRotation";
import { turnAbout } from "./turnAbout";
import { turnRotation } from "./turnRotation";
import { withoutRate } from "./withoutRate";

/** Compile the shape; each value binding supplies only this read's parameters. */
export function compileFrame<Input>(
  actor: string,
  shape: FrameTarget,
  register: IRegisterFrame<Input>,
): IFramePlan<Input> {
  switch (shape.type) {
    case "world":
      return {
        still: true,
        bind(values, mode) {
          const transform = (values as Extract<FrameTarget, { type: "world" }>)
            .transform;
          const fixed =
            mode === "transform" || mode === "neighbor"
              ? transform
              : copyTransform(transform);
          return {
            at: () => fixed,
            neighbor:
              mode === "center"
                ? (next) => this.bind(next, "neighbor")
                : undefined,
          };
        },
      };
    case "offset": {
      const of = compileFrame(actor, shape.of, register);
      const axes = shape.axes ?? "of";
      return {
        still: of.still,
        bind(values, mode) {
          const offset = values as Extract<FrameTarget, { type: "offset" }>;
          const base = of.bind(
            offset.of,
            axes === "of" ? withoutRate(mode) : mode,
          );
          function bindOffset(
            value: typeof offset,
            child: IFrameBinding<Input>,
            use: FrameMode,
          ): IFrameBinding<Input> {
            const transform =
              use === "transform" || use === "neighbor"
                ? value.transform
                : copyTransform(value.transform);
            const compose = prepareCompose(transform, value.axes ?? "of");
            const at: IReadFrame<Input> = (t, input) =>
              compose(child.at(t, input));
            const rate: IReadRate<Input> | undefined =
              child.rate === undefined
                ? undefined
                : (t, input) => {
                    const here = child.rate!(t, input);
                    return here === null
                      ? null
                      : { ...here, transform: compose(here.transform) };
                  };
            return bindFrame(of.still, use, at, rate, (next) => {
              const value = next as typeof offset;
              return bindOffset(value, child.neighbor!(value.of), "neighbor");
            });
          }
          return bindOffset(offset, base, mode);
        },
      };
    }
    case "surfacePatch": {
      type Patch = IAutoMovieMotionFrameTargetSurfacePatch<FrameTarget>;
      const of = compileFrame(actor, shape.of, register);
      const toward =
        shape.placement.type === "nearest"
          ? compileFrame(actor, shape.placement.toward, register)
          : undefined;
      const still = of.still && (toward?.still ?? true);
      return {
        still,
        bind(values, mode) {
          const patch = values as Patch;
          const childMode = withoutRate(mode);
          const base = of.bind(patch.of, childMode);
          const origin =
            patch.placement.type === "nearest"
              ? toward!.bind(patch.placement.toward, childMode)
              : undefined;
          function bindPatch(
            value: Patch,
            base: IFrameBinding<Input>,
            origin: IFrameBinding<Input> | undefined,
            use: FrameMode,
          ): IFrameBinding<Input> {
            const placement = value.placement;
            let at: IReadFrame<Input>;
            if (placement.type === "offset") {
              const offset = prepareMotionFrameSurfaceOffset(placement);
              at = (t, input) => offset(base.at(t, input));
            } else {
              const nearest = prepareMotionFrameSurfaceNearest(
                placement.radius,
              );
              at = (t, input) =>
                nearest(base.at(t, input), origin!.at(t, input).position);
            }
            return bindFrame(still, use, at, undefined, (next) => {
              const value = next as Patch;
              const child = base.neighbor!(value.of);
              const toward =
                value.placement.type === "nearest"
                  ? origin!.neighbor!(value.placement.toward)
                  : undefined;
              return bindPatch(value, child, toward, "neighbor");
            });
          }
          return bindPatch(patch, base, origin, mode);
        },
      };
    }
    case "mirror": {
      const of = compileFrame(actor, shape.of, register);
      const plane = compileFrame(actor, shape.plane, register);
      const still = of.still && plane.still;
      const fixedPlane = shape.plane.type === "world";
      return {
        still,
        bind(values, mode) {
          const mirror = values as Extract<FrameTarget, { type: "mirror" }>;
          const base = of.bind(
            mirror.of,
            fixedPlane ? mode : withoutRate(mode),
          );
          const glass = plane.bind(mirror.plane, withoutRate(mode));
          function bindMirror(
            base: IFrameBinding<Input>,
            glass: IFrameBinding<Input>,
            use: FrameMode,
            center?: {
              rotation: IAutoMovieQuaternion;
              halfTurn: IAutoMovieQuaternion;
            },
          ): IFrameBinding<Input> {
            let at: IReadFrame<Input>;
            let rate: IReadRate<Input> | undefined;
            let prepared: typeof center;
            if (
              plane.still &&
              (use === "sample" || use === "fixed" || fixedPlane)
            ) {
              const read = captureBinding(() => {
                const frame = glass.at(0);
                const rotation = frame.rotation;
                const halfTurn =
                  center !== undefined &&
                  sameRotation(rotation, center.rotation)
                    ? center.halfTurn
                    : mirrorHalfTurn(frame);
                return { origin: frame.position, rotation, halfTurn };
              });
              if (use === "center") prepared = read();
              at = (t, input) => {
                const frame = base.at(t, input);
                const { origin, halfTurn } = read();
                return reflect(frame, origin, halfTurn);
              };
              if (base.rate !== undefined)
                rate = (t, input) => {
                  const here = base.rate!(t, input);
                  if (here === null) return null;
                  const { origin, halfTurn } = read();
                  return reflectSample(here, origin, halfTurn);
                };
            } else
              at = (t, input) => {
                const frame = base.at(t, input);
                const mirror = glass.at(t, input);
                return reflect(frame, mirror.position, mirrorHalfTurn(mirror));
              };
            return bindFrame(still, use, at, rate, (next) => {
              const value = next as typeof mirror;
              return bindMirror(
                base.neighbor!(value.of),
                glass.neighbor!(value.plane),
                "neighbor",
                prepared,
              );
            });
          }
          return bindMirror(base, glass, mode);
        },
      };
    }
    case "turn": {
      const of = compileFrame(actor, shape.of, register);
      const from = compileFrame(actor, shape.from, register);
      const to = compileFrame(actor, shape.to, register);
      const still = of.still && from.still && to.still;
      return {
        still,
        bind(values, mode) {
          const turn = values as Extract<FrameTarget, { type: "turn" }>;
          const childMode = withoutRate(mode);
          const base = of.bind(turn.of, childMode);
          const tail = from.bind(turn.from, childMode);
          const head = to.bind(turn.to, childMode);
          function bindTurn(
            value: typeof turn,
            base: IFrameBinding<Input>,
            tail: IFrameBinding<Input>,
            head: IFrameBinding<Input>,
            use: FrameMode,
            center?: IPreparedTurn,
          ): IFrameBinding<Input> {
            const degrees = value.degrees;
            const angle =
              center?.degrees === degrees ? center : prepareTurnAngle(degrees);
            let at: IReadFrame<Input>;
            if (
              (use === "sample" || use === "fixed") &&
              from.still &&
              to.still
            ) {
              const line = captureBinding(() => {
                const origin = tail.at(0).position;
                return {
                  origin,
                  rotation: turnRotation(origin, head.at(0).position, angle),
                };
              });
              at = (t, input) => {
                const frame = base.at(t, input);
                const { origin, rotation } = line();
                return turnAbout(frame, origin, rotation);
              };
            } else {
              at = (t, input) => {
                const frame = base.at(t, input);
                const origin = tail.at(t, input).position;
                return turnAbout(
                  frame,
                  origin,
                  turnRotation(origin, head.at(t, input).position, angle),
                );
              };
            }
            return bindFrame(still, use, at, undefined, (next) => {
              const value = next as typeof turn;
              return bindTurn(
                value,
                base.neighbor!(value.of),
                tail.neighbor!(value.from),
                head.neighbor!(value.to),
                "neighbor",
                angle,
              );
            });
          }
          return bindTurn(turn, base, tail, head, mode);
        },
      };
    }
    case "root":
    case "link":
    case "segment":
    case "site": {
      const { entity = actor, ...target } = shape;
      let at: IReadFrame<Input>;
      let read: () => AutoMovieCoreMotionFrame.IReader<Input>;
      register({
        entity,
        bind(bound) {
          read = bound;
          at = bindLeaf(() => {
            const reader = bound();
            switch (target.type) {
              case "root":
                return (t, input) =>
                  input === undefined ? reader.root(t) : reader.root(t, input);
              case "link":
                return reader.link(target.link);
              case "segment":
                return reader.segment(target.link, target.share, target.face);
              case "site":
                return reader.site(target.site);
            }
          });
        },
      });
      return {
        still: false,
        bind(_values, mode) {
          return {
            at,
            rate:
              mode === "sample"
                ? bindLeaf(() => read().rate(target))
                : undefined,
            neighbor:
              mode === "center"
                ? (next) => this.bind(next, "neighbor")
                : undefined,
          };
        },
      };
    }
  }
}
