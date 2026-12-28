import type {
  IAutoMovieGeometryPartCompiled,
  IAutoMovieGeometryPartSpaceCompiled,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieEnvironmentCoupling,
  IAutoMovieStagingBindings,
  IAutoMovieStagingGroup,
} from "@automovie/interface";

import { finding } from "../../diagnostics/finding";

/**
 * Preserve environment layout couplings when staged bodies replace their participating
 * occurrences or openings without explicit caller bindings.
 *
 * When every participant of a layout coupling is replaced by a staged body carrying the
 * referenced control, synthesizes a staging binding group over `[startId, end]` so the
 * coupling holds automatically. When a coupling is only partially replaced (or a replacement
 * body lacks the coupled control), records a conflict finding naming the lost relation.
 */
export function bindReplacedSpaceCouplings(
  props: bindReplacedSpaceCouplings.IProps,
): readonly IAutoMovieStagingGroup[] {
  const { layouts, standsFor, compiledByBody, explicitBindings, startId, internalId, faults } = props;
  if (layouts.length === 0 || standsFor.size === 0) return [];

  const explicitKeys = new Set<string>();
  for (const b of explicitBindings) {
    for (const m of b.members) {
      explicitKeys.add(`${JSON.stringify(m.joint.thing)}\0${m.joint.joint}`);
    }
  }

  const out: IAutoMovieStagingGroup[] = [];
  for (const { path, layout } of layouts) {
    const couplings = layout.couplings;
    if (!couplings || couplings.length === 0) continue;
    for (let i: number = 0; i < couplings.length; ++i) {
      const scoped: IAutoMovieEnvironmentCoupling = scopeCoupling(path, couplings[i]!);
      const joints: readonly IAutoMovieEnvironmentCoupling.IJoint[] = couplingJoints(scoped);
      if (joints.length === 0) continue;

      let anyReplaced: boolean = false;
      let allExplicit: boolean = true;
      for (const j of joints) {
        const thingKey: string = JSON.stringify(j.thing);
        if (standsFor.has(thingKey)) anyReplaced = true;
        if (!explicitKeys.has(`${thingKey}\0${j.joint}`)) allExplicit = false;
      }
      if (!anyReplaced || allExplicit) continue;

      const members: IAutoMovieStagingBindings.IMember[] = [];
      const seen = new Set<string>();
      const missingParts: string[] = [];
      for (const j of joints) {
        const thingKey: string = JSON.stringify(j.thing);
        const memberKey: string = `${thingKey}\0${j.joint}`;
        if (seen.has(memberKey)) continue;
        seen.add(memberKey);

        const bodyId: string | undefined = standsFor.get(thingKey);
        if (bodyId === undefined) {
          missingParts.push(`${j.thing.join("/")}.${j.joint} (unreplaced)`);
          continue;
        }
        const controlName: string | undefined = resolveBodyControl(
          compiledByBody.get(bodyId),
          j.joint,
        );
        if (controlName === undefined) {
          missingParts.push(`${j.thing.join("/")}.${j.joint} (absent on body "${bodyId}")`);
          continue;
        }
        members.push({
          joint: j,
          as: {
            type: "coordinate",
            coordinate: { body: bodyId, of: controlName },
          },
        });
      }

      if (missingParts.length > 0) {
        const relationNames: string = joints
          .map((j) => `${j.thing.join("/")}.${j.joint}`)
          .join(" <-> ");
        faults.push(
          finding(
            "conflict",
            ["space", ...path, "layout", "couplings", i],
            [],
            relationNames,
            "All participants of a replaced space coupling bound to staged bodies",
            `Space coupling (${relationNames}) lost relation when replacing occurrences without bindings: ${missingParts.join(", ")}.`,
            "Replace every participant of the coupling with a body exporting its control, or supply explicit scene bindings.",
          ),
        );
        continue;
      }

      out.push({
        type: "group",
        id: internalId(`__space_coupling_${i}`),
        statements: [],
        bindings: {
          during: {
            type: "interval",
            from: { type: "instant", id: startId },
            to: null,
          },
          prefix: internalId(`__space_coupling_stmt_${i}`),
          couplings: [scoped],
          members,
        },
      });
    }
  }
  return out;
}

export namespace bindReplacedSpaceCouplings {
  export interface IProps {
    readonly layouts: readonly IAutoMovieGeometryPartSpaceCompiled.ILayout[];
    readonly standsFor: ReadonlyMap<string, string>;
    readonly compiledByBody: ReadonlyMap<string, IAutoMovieGeometryPartCompiled>;
    readonly explicitBindings: readonly IAutoMovieStagingBindings[];
    readonly startId: string;
    readonly internalId: (stem: string) => string;
    readonly faults: IAutoMovieCompilerFinding[];
  }
}

function scopeJoint(
  prefix: readonly string[],
  joint: IAutoMovieEnvironmentCoupling.IJoint,
): IAutoMovieEnvironmentCoupling.IJoint {
  return prefix.length === 0
    ? joint
    : { thing: [...prefix, ...joint.thing], joint: joint.joint };
}

function scopeCoupling(
  prefix: readonly string[],
  coupling: IAutoMovieEnvironmentCoupling,
): IAutoMovieEnvironmentCoupling {
  if (prefix.length === 0) return coupling;
  if (coupling.type === "table") {
    return {
      ...coupling,
      leader: scopeJoint(prefix, coupling.leader),
      follower: scopeJoint(prefix, coupling.follower),
    };
  }
  return {
    ...coupling,
    terms: coupling.terms.map((term) => ({
      ...term,
      coordinate: scopeJoint(prefix, term.coordinate),
      ...(term.times !== undefined ? { times: scopeJoint(prefix, term.times) } : {}),
    })),
    ...(coupling.holds !== undefined ? { holds: scopeJoint(prefix, coupling.holds) } : {}),
  };
}

function couplingJoints(
  coupling: IAutoMovieEnvironmentCoupling,
): readonly IAutoMovieEnvironmentCoupling.IJoint[] {
  if (coupling.type === "table") return [coupling.leader, coupling.follower];
  const out: IAutoMovieEnvironmentCoupling.IJoint[] = [];
  for (const term of coupling.terms) {
    out.push(term.coordinate);
    if (term.times !== undefined) out.push(term.times);
  }
  if (coupling.holds !== undefined) out.push(coupling.holds);
  return out;
}

function resolveBodyControl(
  compiled: IAutoMovieGeometryPartCompiled | undefined,
  jointName: string,
): string | undefined {
  if (compiled === undefined) return jointName;
  if (Object.hasOwn(compiled.controls, jointName)) return jointName;
  let matched: string | undefined;
  for (const [name, ctrl] of Object.entries(compiled.controls)) {
    if (ctrl.target === jointName) {
      if (matched !== undefined) return undefined;
      matched = name;
    }
  }
  return matched;
}
