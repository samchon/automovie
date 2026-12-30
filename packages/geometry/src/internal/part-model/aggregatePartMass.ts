import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMovieCompiledModel,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IAutoMovieGeometryPartCompiled } from "../../model/IAutoMovieGeometryPartCompiled";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";
import { compareCodeUnits } from "../text-order/compareCodeUnits";
import type { IPartMassContribution } from "./IPartMassContribution";
import { setOwnProperty } from "./setOwnProperty";
import { summarizePartMassRows } from "./summarizePartMassRows";

/**
 * Aggregate resolved physical mass contributions once per part into model-wide and per-link
 * mass properties using the parallel-axis theorem.
 *
 * Contributions are ordered deterministically by part identifier before summation so the
 * resulting mass, center of mass and inertia tensor are independent of authoring order.
 */
export function aggregatePartMass(
  contributions: readonly IPartMassContribution[],
  linkFrames: ReadonlyMap<string, IAutoMovieTransform>,
  issues: ModelIssues,
  options?: {
    readonly includeLinks?: boolean;
    readonly local?: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.IMassItem>;
  },
): {
  readonly masses: Readonly<Record<string, number>>;
  readonly moments: Readonly<Record<string, IAutoMovieCombinePhysicalMassProperties.IPart>>;
  readonly properties: IAutoMovieCompiledModel.IMassProperties | null;
  readonly linkProperties: Readonly<Record<string, IAutoMovieCompiledModel.IMassProperties>>;
} {
  const includeLinks: boolean = options?.includeLinks ?? true;
  const localByPart: ReadonlyMap<string, IAutoMovieGeometryPartCompiled.IMassItem> | undefined =
    options?.local;
  const ordered: readonly IPartMassContribution[] = [...contributions].sort(
    (a: IPartMassContribution, b: IPartMassContribution): number =>
      compareCodeUnits(a.partId, b.partId),
  );
  const masses: Record<string, number> = {};
  const moments: Record<string, IAutoMovieCombinePhysicalMassProperties.IPart> = {};
  const byLink: Map<string, IAutoMovieCombinePhysicalMassProperties.IPart[]> = new Map();
  const invByLink: Map<
    string,
    {
      readonly invRot: IAutoMovieTransform["rotation"];
      readonly toLocal: (point: IAutoMovieVector3) => IAutoMovieVector3;
    }
  > = new Map();
  const allRows: IAutoMovieCombinePhysicalMassProperties.IPart[] = [];
  const seenParts: Set<string> = new Set();

  for (const item of ordered) {
    if (seenParts.has(item.partId)) {
      issues.tell(
        "model.mass",
        "duplicate",
        item.path,
        `Mass contribution for part "${item.partId}" was claimed more than once.`,
        item.partId,
      );
      continue;
    }
    seenParts.add(item.partId);
    if (item.mass > 0 && item.mass !== Infinity) {
      // Admissible positive contribution.
    } else {
      issues.tell(
        "model.mass",
        "range",
        item.path,
        `Expected positive mass in kilograms for "${item.partId}"; received ${item.mass} kg.`,
        item.mass,
      );
      continue;
    }
    // Scaling a unit inertia by kilograms can overflow before rotation
    // multiplies an infinite principal value by a zero basis component.
    const { x, y, z } = item.inertia;
    if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) === Infinity) {
      issues.tell(
        "model.mass",
        "range",
        item.path,
        `Principal inertia overflowed binary64 for "${item.partId}".`,
        item.mass,
      );
      continue;
    }
    setOwnProperty(masses, item.partId, item.mass);
    const row: IAutoMovieCombinePhysicalMassProperties.IPart = {
      mass: item.mass,
      centerOfMass: item.centerOfMass,
      inertia: item.inertia,
      inertiaRotation: item.inertiaRotation,
    };
    setOwnProperty(moments, item.partId, row);
    allRows.push(row);

    if (!includeLinks) continue;
    const direct: IAutoMovieGeometryPartCompiled.IMassItem | undefined =
      localByPart?.get(item.partId);
    if (direct !== undefined && linkFrames.has(item.link)) {
      const localRow: IAutoMovieCombinePhysicalMassProperties.IPart = {
        mass: item.mass,
        centerOfMass: direct.localCom,
        inertia: item.inertia,
        inertiaRotation: direct.localInertiaRotation,
      };
      const list: IAutoMovieCombinePhysicalMassProperties.IPart[] | undefined =
        byLink.get(item.link);
      if (list) list.push(localRow);
      else byLink.set(item.link, [localRow]);
      continue;
    }

    let cachedInv = invByLink.get(item.link);
    if (cachedInv === undefined) {
      const linkFrame: IAutoMovieTransform | undefined = linkFrames.get(item.link);
      if (linkFrame) {
        const invLink: IAutoMovieTransform = invertFrame(linkFrame);
        cachedInv = {
          invRot: invLink.rotation,
          toLocal: preparePoint({
            position: invLink.translation,
            rotation: invLink.rotation,
          }),
        };
        invByLink.set(item.link, cachedInv);
      }
    }
    if (cachedInv !== undefined) {
      const localRow: IAutoMovieCombinePhysicalMassProperties.IPart = {
        mass: item.mass,
        centerOfMass: cachedInv.toLocal(item.centerOfMass),
        inertia: item.inertia,
        inertiaRotation: multiply(cachedInv.invRot, item.inertiaRotation),
      };
      const list: IAutoMovieCombinePhysicalMassProperties.IPart[] | undefined =
        byLink.get(item.link);
      if (list) list.push(localRow);
      else byLink.set(item.link, [localRow]);
    }
  }

  const properties: IAutoMovieCompiledModel.IMassProperties | null =
    summarizePartMassRows(allRows, ["physics"], issues);
  const linkProperties: Record<string, IAutoMovieCompiledModel.IMassProperties> = {};
  for (const [link, rows] of byLink) {
    const summary: IAutoMovieCompiledModel.IMassProperties | null =
      summarizePartMassRows(rows, ["physics", link], issues);
    if (summary !== null) setOwnProperty(linkProperties, link, summary);
  }

  return { masses, moments, properties, linkProperties };
}
