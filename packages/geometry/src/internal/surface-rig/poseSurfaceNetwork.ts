import type {
  IAutoMovieGeometryError,
  IAutoMoviePoseSurfaceNetwork,
  IAutoMovieResult,
  IAutoMovieSurfaceNetwork,
  IAutoMovieSweep,
  IAutoMovieSweepBinding,
  IAutoMovieVector3,
} from "@automovie/interface";

import { checkBindingNames } from "../mesh-sweep/checkBindingNames";
import { createBoneMotion } from "../mesh-sweep/createBoneMotion";
import { poseBoundSweep } from "../mesh-sweep/poseBoundSweep";
import { rotateVector } from "../rotation/quaternion";

/**
 * Pose bound sweeps and move free geometry with its assigned bones.
 *
 * Each sweep whose joints cannot keep its volume is an error beside the posed network.
 */
export function poseSurfaceNetwork(
  props: IAutoMoviePoseSurfaceNetwork.IProps,
): IAutoMovieResult<IAutoMovieSurfaceNetwork, IAutoMovieGeometryError> {
  const { network, bindings } = props;
  const errors: IAutoMovieGeometryError[] = [];
  const warnings: IAutoMovieGeometryError[] = [];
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
        if (binding === undefined) return [name, sweep];
        const made: IAutoMovieResult<IAutoMovieSweep, IAutoMovieGeometryError> = poseBoundSweep(
          {
            sweep,
            binding,
            rest: props.rest,
            posed: props.posed,
            volumeDeviation: props.volumeDeviation,
          },
          motion,
        );
        if (!made.success)
          errors.push(...made.errors.map((error) => ({ ...error, path: `network.sweeps.${name}` })));
        if (made.warnings !== undefined)
          warnings.push(...made.warnings.map((warning) => ({ ...warning, path: `network.sweeps.${name}` })));
        return [name, made.value];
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
              const bone: string | undefined =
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
              const bone: string | undefined =
                bindings.curves?.[name];
              if (bone === undefined) return [name, c];
              const m = motion(bone);
              const through: IAutoMovieVector3[] = c.through.map(
                (p: IAutoMovieVector3): IAutoMovieVector3 => m.apply(p),
              );
              return [
                name,
                c.type === "across"
                  ? { ...c, through, normal: rotateVector(m.rotation, c.normal) }
                  : c.type === "along"
                    ? { ...c, through, direction: rotateVector(m.rotation, c.direction) }
                    : { ...c, through },
              ];
            },
          ),
        );
  const rings: IAutoMovieSurfaceNetwork.IRing[] | undefined =
    network.rings?.map(
      (
        ring: IAutoMovieSurfaceNetwork.IRing,
      ): IAutoMovieSurfaceNetwork.IRing => {
        const bone: string | undefined =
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
  const value: IAutoMovieSurfaceNetwork = {
    ...network,
    sweeps,
    ...(nodes === undefined ? {} : { nodes }),
    ...(curves === undefined ? {} : { curves }),
    ...(rings === undefined ? {} : { rings }),
  };
  const extra = warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...extra }
    : { success: false, value, errors, ...extra };
}
