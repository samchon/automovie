import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanBranches } from "../../internal/model/humanBranches";
import { humanParameterRig } from "../../internal/model/humanParameterRig";
import type { IHumanPolygonBoneEdit } from "./IHumanPolygonInspection";

/**
 * Convert a deterministic parameter rig into an explicit relative-length
 * `IAutoMovieHumanInput.IBones` fixture (`bones: { T, sections }`), optionally
 * applying signed bone-length edits in metres.
 *
 * All outputs are explicitly labelled synthetic so they are never confused with
 * restricted specimen measurements. Under `bones.sections`, foot landmarks
 * (`heel`, `heelMiddle`, `ballMiddle`) are authored as offsets from their
 * owning `Foot` pivot so the compiler transports them with the ankle when an
 * ancestor leg bone changes length or direction.
 */
export function deriveSyntheticPolygonBones(
  parameters: Omit<IAutoMovieHumanParameters, "pose">,
  fixtureLabel: string,
  edits: readonly IHumanPolygonBoneEdit[] = [],
): IAutoMovieHumanInput.IBones {
  const rig = humanParameterRig(parameters);
  if (!rig.success)
    throw new Error(`Cannot derive synthetic bones for ${fixtureLabel}.`, { cause: rig.errors });

  const byJoint: Map<AutoMovieHumanJointName, IAutoMovieHumanInput.IObservation> = new Map();
  for (const item of rig.value.observations) byJoint.set(item.joint, item);

  const editMap: Map<AutoMovieHumanJointName, number> = new Map();
  for (const edit of edits) {
    if (!Number.isFinite(edit.deltaMetres))
      throw new RangeError(`Non-finite length delta for ${edit.joint}.`);
    editMap.set(edit.joint, (editMap.get(edit.joint) ?? 0) + edit.deltaMetres);
  }

  const source: string = `Synthetic polygon-viewer fixture (${fixtureLabel})`;
  const T: IAutoMovieHumanInput.IBone[] = [];
  const sections: Partial<Record<AutoMovieHumanJointName, IAutoMovieHumanInput.ICalipers>> = {};
  const reachedEnds: Set<AutoMovieHumanJointName> = new Set();

  humanBranches((_region, _side, parent, groups, end): void => {
    for (const [slot, group] of groups.entries()) {
      const joint: AutoMovieHumanJointName = group.find(
        (name: AutoMovieHumanJointName): boolean =>
          !name.endsWith("Scapula") && !name.endsWith("Subtalar"),
      )!;
      const obs: IAutoMovieHumanInput.IObservation | undefined = byJoint.get(joint);
      const nextJoint: AutoMovieHumanJointName | undefined =
        slot + 1 < groups.length ? groups[slot + 1]![0]! : end;
      const target: IAutoMovieVector3 | undefined =
        nextJoint !== undefined ? byJoint.get(nextJoint)?.center : obs?.toward;
      if (!obs || !target)
        throw new Error(`Missing T observation or endpoint for ${joint}.`);

      const delta: IAutoMovieVector3 = V.subtract(target, obs.center);
      const nominalLength: number = Math.hypot(delta.x, delta.y, delta.z);
      if (!(nominalLength > 0))
        throw new Error(`Degenerate bone segment for ${joint}.`);
      const direction: IAutoMovieVector3 = V.scale(delta, 1 / nominalLength);
      const length: number = nominalLength + (editMap.get(joint) ?? 0);
      if (!(length > 0 && Number.isFinite(length)))
        throw new RangeError(`Edited bone length must stay positive for ${joint}.`);

      let offset: IAutoMovieVector3 | undefined;
      if (slot === 0) {
        if (!obs.transverse)
          throw new Error(`Missing transverse datum at branch start ${joint}.`);
        if (!reachedEnds.has(joint)) {
          const parentCenter: IAutoMovieVector3 =
            parent === null ? V.create(0, 0, 0) : byJoint.get(parent)!.center;
          offset = V.subtract(obs.center, parentCenter);
        }
      }

      T.push({
        joint,
        source,
        ...(offset === undefined ? {} : { offset }),
        direction,
        length,
        ...(slot === 0 && obs.transverse ? { transverse: obs.transverse } : {}),
      });
    }
    if (end !== undefined) reachedEnds.add(end);
  });

  // Author calipers in metres with foot landmarks relative to the Foot pivot.
  for (const obs of rig.value.observations) {
    const calipers: IAutoMovieHumanInput.ICalipers = {
      ...(obs.radius === undefined ? {} : { radius: obs.radius }),
      ...(obs.section === undefined ? {} : { section: obs.section }),
      ...(obs.wristRadius === undefined ? {} : { wristRadius: obs.wristRadius }),
      ...(obs.foot === undefined
        ? {}
        : {
            foot: {
              heel: V.subtract(obs.foot.heel, obs.center),
              heelMiddle: V.subtract(obs.foot.heelMiddle, obs.center),
              ballMiddle: V.subtract(obs.foot.ballMiddle, obs.center),
              heelBreadth: obs.foot.heelBreadth,
              ballBreadth: obs.foot.ballBreadth,
            },
          }),
    };
    sections[obs.joint] = calipers;
  }

  return { T, sections };
}
