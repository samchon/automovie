import type {
  AutoMovieHumanoidBone,
  IAutoMoviePoseSurfaceNetwork,
  IAutoMovieSurfaceNetwork,
  IAutoMovieSweep,
  IAutoMovieSweepBinding,
  IAutoMovieVector3,
} from "@automovie/interface";

import { checkBindingNames } from "../mesh-sweep/checkBindingNames";
import { createBoneMotion } from "../mesh-sweep/createBoneMotion";
import { poseBoundSweep } from "../mesh-sweep/poseBoundSweep";
import { rotateVector } from "../rotation/quaternion";

/** Pose bound sweeps and move free geometry with its assigned bones. */
export function poseSurfaceNetwork(
  props: IAutoMoviePoseSurfaceNetwork.IProps,
): IAutoMovieSurfaceNetwork {
  const { network, bindings } = props;
  const motion = createBoneMotion({
    rest: props.rest,
    posed: props.posed,
  });
  checkBindingNames(Object.keys(network.sweeps), bindings.sweeps, "sweep");
  checkBindingNames(Object.keys(network.nodes ?? {}), bindings.nodes, "node");
  checkBindingNames(
    Object.keys(network.curves ?? {}),
    bindings.curves,
    "curve",
  );
  checkBindingNames(
    (network.rings ?? []).map(
      (r: IAutoMovieSurfaceNetwork.IRing): string => r.name,
    ),
    bindings.rings,
    "ring",
  );
  const sweeps: Record<string, IAutoMovieSweep> = Object.fromEntries(
    Object.entries(network.sweeps).map(
      ([name, sweep]: [string, IAutoMovieSweep]): [
        string,
        IAutoMovieSweep,
      ] => {
        const binding: IAutoMovieSweepBinding | undefined =
          bindings.sweeps?.[name];
        return [
          name,
          binding === undefined
            ? sweep
            : poseBoundSweep(
                {
                  sweep,
                  binding,
                  rest: props.rest,
                  posed: props.posed,
                  preserveVolume: props.preserveVolume,
                },
                motion,
              ),
        ];
      },
    ),
  );
  const nodes: Record<string, IAutoMovieSurfaceNetwork.INode> | undefined =
    network.nodes === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(network.nodes).map(
            ([name, n]: [string, IAutoMovieSurfaceNetwork.INode]): [
              string,
              IAutoMovieSurfaceNetwork.INode,
            ] => {
              const bone: AutoMovieHumanoidBone | undefined =
                bindings.nodes?.[name];
              return [
                name,
                n.type === "point" && bone !== undefined
                  ? { ...n, position: motion(bone).apply(n.position) }
                  : n,
              ];
            },
          ),
        );
  const curves: Record<string, IAutoMovieSurfaceNetwork.ICurve> | undefined =
    network.curves === undefined
      ? undefined
      : Object.fromEntries(
          Object.entries(network.curves).map(
            ([name, c]: [string, IAutoMovieSurfaceNetwork.ICurve]): [
              string,
              IAutoMovieSurfaceNetwork.ICurve,
            ] => {
              const bone: AutoMovieHumanoidBone | undefined =
                bindings.curves?.[name];
              if (bone === undefined) return [name, c];
              const m = motion(bone);
              return [
                name,
                {
                  ...c,
                  ...(c.through === undefined
                    ? {}
                    : {
                        through: c.through.map((p: IAutoMovieVector3) =>
                          m.apply(p),
                        ),
                      }),
                  ...(c.direction === undefined
                    ? {}
                    : {
                        direction: rotateVector(m.rotation, c.direction),
                      }),
                  ...(c.normal === undefined
                    ? {}
                    : {
                        normal: rotateVector(m.rotation, c.normal),
                      }),
                },
              ];
            },
          ),
        );
  const rings: IAutoMovieSurfaceNetwork.IRing[] | undefined =
    network.rings?.map(
      (
        ring: IAutoMovieSurfaceNetwork.IRing,
      ): IAutoMovieSurfaceNetwork.IRing => {
        const bone: AutoMovieHumanoidBone | undefined =
          bindings.rings?.[ring.name];
        if (bone === undefined || ring.hold?.type !== "positions") return ring;
        const m = motion(bone);
        return {
          ...ring,
          hold: {
            type: "positions",
            positions: ring.hold.positions.map((p: IAutoMovieVector3) => m.apply(p)),
          },
        };
      },
    );
  return {
    ...network,
    sweeps,
    ...(nodes === undefined ? {} : { nodes }),
    ...(curves === undefined ? {} : { curves }),
    ...(rings === undefined ? {} : { rings }),
  };
}
