import type {
  IAutoMovieEnvironmentFinish,
  IAutoMovieEnvironmentGrade,
  IAutoMovieEnvironmentGroundPoint,
  IAutoMovieEnvironmentHeight,
  IAutoMovieEnvironmentOutline,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentPlanting,
  IAutoMovieEnvironmentRelief,
  IAutoMovieEnvironmentSpecies,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieErrorRange,
} from "@automovie/interface";

import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentModel } from "../IEnvironmentModel";
import type { IEnvironmentOutline } from "../IEnvironmentOutline";
import { admitEnvironmentFinish } from "../admitEnvironmentFinish";
import { admitEnvironmentNumber } from "../admitEnvironmentNumber";
import { describeEnvironmentId } from "../describeEnvironmentId";
import { planEnvironmentOutline } from "../planEnvironmentOutline";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainPlan } from "./ITerrainPlan";
import type { ITerrainPlanned } from "./ITerrainPlanned";
import type { ITerrainPlanting } from "./ITerrainPlanting";
import type { ITerrainSpecies } from "./ITerrainSpecies";
import { TERRAIN_PLANT_LIMIT } from "./TERRAIN_PLANT_LIMIT";
import { describeTerrainPlantingId } from "./describeTerrainPlantingId";
import { planTerrainArea } from "./planTerrainArea";

/**
 * Admit every number, name, finish, area and model that a terrain states.
 *
 * @returns The plan, or `null` after a finding.
 */
export function admitTerrain(
  content: IAutoMovieEnvironmentTerrain,
  context: IEnvironmentDraftContext,
): ITerrainPlan | null {
  let admitted: boolean = true;
  const report = (finding: IEnvironmentFinding): void => {
    admitted = false;
    context.report(finding);
  };
  const number = (
    path: string,
    value: number,
    range: Omit<IAutoMovieErrorRange, "kind">,
  ): boolean => admitEnvironmentNumber(path, value, range, report);
  const finish = (path: string, value: IAutoMovieEnvironmentFinish): boolean =>
    admitEnvironmentFinish(value, path, report);
  const name = (
    path: string,
    id: string,
    names: Set<string>,
    describe: (id: string) => string | null = describeEnvironmentId,
  ): void => {
    const reason: string | null = names.has(id)
      ? `"${id}" is named twice`
      : describe(id);
    names.add(id);
    if (reason !== null)
      report({
        kind: "parameter",
        axis: path,
        value: id,
        reason,
        fix: "give it a name of its own",
      });
  };
  const grade = (path: string, value: IAutoMovieEnvironmentGrade): void => {
    number(`${path}.margin`, value.margin ?? 0, LENGTH);
    number(`${path}.shoulder`, value.shoulder ?? 0, LENGTH);
    number(`${path}.cut`, value.cut, RATE);
    number(`${path}.fill`, value.fill, RATE);
  };
  const area = (
    path: string,
    outline: IAutoMovieEnvironmentOutline,
  ): ITerrainArea | null => {
    const planned: IEnvironmentOutline | null = planEnvironmentOutline(
      outline,
      path,
      report,
    );
    return planned === null ? null : planTerrainArea(planned.region);
  };

  number("width", content.width, SIZE);
  number("depth", content.depth, SIZE);
  number("tolerance", content.tolerance, SIZE);
  finish("finish", content.finish);
  relief(content.relief);

  const padNames: Set<string> = new Set();
  const pads: ITerrainPlan["pads"] = (content.pads ?? []).map(
    (
      source: IAutoMovieEnvironmentPad,
    ): ITerrainPlanned<IAutoMovieEnvironmentPad, ITerrainArea | null> => {
      const path: string = `pads.${source.id}`;
      name(path, source.id, padNames);
      grade(`${path}.grade`, source.grade);
      if (source.height !== undefined) height(`${path}.height`, source.height);
      const areaType: unknown = source.area.type;
      if (areaType === "entry") return { source, area: null };
      if (areaType !== "outline") {
        report({
          kind: "parameter",
          axis: `${path}.area.type`,
          value: areaType,
          reason: `"${String(areaType)}" is no pad area`,
          fix: 'state an "outline" or an "entry"',
        });
        return { source, area: null };
      }
      const { outline } = source.area as {
        readonly outline: IAutoMovieEnvironmentOutline;
      };
      if (outline.type === "polygon" && (outline.holes ?? []).length !== 0)
        report({
          kind: "parameter",
          axis: `${path}.area.outline.holes`,
          value: outline.holes,
          reason: "a pad has no holes",
          fix: "state several pads of one height around what is left out",
        });
      return { source, area: area(`${path}.area.outline`, outline) };
    },
  );
  const paths: readonly IAutoMovieEnvironmentPath[] = content.paths ?? [];
  const pathNames: Set<string> = new Set();
  for (const source of paths) {
    const path: string = `paths.${source.id}`;
    name(path, source.id, pathNames);
    number(`${path}.width`, source.width, SIZE);
    if (source.maximumSlope !== undefined)
      number(`${path}.maximumSlope`, source.maximumSlope, {
        ...LENGTH,
        unit: "",
      });
    if (source.finish !== undefined) finish(`${path}.finish`, source.finish);
    grade(`${path}.grade`, source.grade);
    if (source.points.length < 2)
      report({
        kind: "parameter",
        axis: `${path}.points`,
        value: source.points,
        reason: `a path runs between points, and it states ${source.points.length}`,
        fix: "state at least two",
      });
    source.points.forEach(
      (point: IAutoMovieEnvironmentPathPoint, i: number): void => {
        const pointType: unknown = point.type;
        if (point.type === "anchor") return;
        if (pointType !== "local") {
          report({
            kind: "parameter",
            axis: `${path}.points.${i}.type`,
            value: pointType,
            reason: `"${String(pointType)}" is no path point`,
            fix: 'state a "local" point or an "anchor"',
          });
          return;
        }
        number(`${path}.points.${i}.x`, point.x, PLACE);
        number(`${path}.points.${i}.z`, point.z, PLACE);
        if (point.height !== undefined)
          number(`${path}.points.${i}.height`, point.height, PLACE);
      },
    );
  }
  const waterNames: Set<string> = new Set();
  const waters: ITerrainPlan["waters"] = (content.water ?? []).flatMap(
    (source): ITerrainPlan["waters"] => {
      const path: string = `water.${source.id}`;
      name(path, source.id, waterNames);
      number(`${path}.height`, source.height, PLACE);
      grade(`${path}.grade`, source.grade);
      finish(`${path}.finish`, source.finish);
      return plan(path, source);
    },
  );
  const amenityNames: Set<string> = new Set();
  (content.amenities ?? []).forEach(
    ({ id, at, heading }: IAutoMovieEnvironmentGroundPoint): void => {
      const path: string = `amenities.${id}`;
      name(path, id, amenityNames);
      number(`${path}.at.x`, at.x, PLACE);
      number(`${path}.at.z`, at.z, PLACE);
      number(`${path}.heading`, heading ?? 0, { ...PLACE, unit: "deg" });
    },
  );
  const regionNames: Set<string> = new Set();
  const regions: ITerrainPlan["regions"] = (content.regions ?? []).flatMap(
    (source): ITerrainPlan["regions"] => {
      const path: string = `regions.${source.id}`;
      name(path, source.id, regionNames);
      finish(`${path}.finish`, source.finish);
      return plan(path, source);
    },
  );
  const holeNames: Set<string> = new Set();
  const holes: ITerrainPlan["holes"] = (content.holes ?? []).flatMap(
    (source): ITerrainPlan["holes"] => {
      const path: string = `holes.${source.id}`;
      name(path, source.id, holeNames);
      return plan(path, source);
    },
  );
  const plantingNames: Set<string> = new Set();
  const plantings: readonly ITerrainPlanting[] = (content.plantings ?? []).map(
    (source: IAutoMovieEnvironmentPlanting): ITerrainPlanting => {
      name(
        `plantings.${source.id}`,
        source.id,
        plantingNames,
        describeTerrainPlantingId,
      );
      return planting(source);
    },
  );
  return admitted
    ? { content, pads, paths, waters, regions, holes, plantings }
    : null;

  function plan<Source extends { outline: IAutoMovieEnvironmentOutline }>(
    path: string,
    source: Source,
  ): ITerrainPlanned<Source>[] {
    const planned: ITerrainArea | null = area(
      `${path}.outline`,
      source.outline,
    );
    return planned === null ? [] : [{ source, area: planned }];
  }

  function height(path: string, value: IAutoMovieEnvironmentHeight): void {
    const type: unknown = value.type;
    if (value.type === "local") number(`${path}.height`, value.height, PLACE);
    else if (type !== "anchor")
      report({
        kind: "parameter",
        axis: `${path}.type`,
        value: type,
        reason: `"${String(type)}" is no height source`,
        fix: 'state a "local" height or an "anchor"',
      });
  }

  function relief(value: IAutoMovieEnvironmentRelief): void {
    const type: unknown = value.type;
    if (type !== "plane" && type !== "noise") {
      number("relief.height", value.height ?? 0, PLACE);
      report({
        kind: "parameter",
        axis: "relief.type",
        value: type,
        reason: `"${String(type)}" is no relief`,
        fix: 'state a "plane" or "noise" relief',
      });
      return;
    }
    number("relief.height", value.height ?? 0, PLACE);
    if (value.type === "plane") {
      number("relief.risePerX", value.risePerX ?? 0, { ...PLACE, unit: "" });
      number("relief.risePerZ", value.risePerZ ?? 0, { ...PLACE, unit: "" });
      return;
    }
    number("relief.amplitude", value.amplitude, SIZE);
    number("relief.wavelength", value.wavelength, SIZE);
    number("relief.octaves", value.octaves, {
      minimum: 1,
      maximum: 8,
      unit: "",
      whole: true,
    });
    number("relief.roughness", value.roughness, {
      minimum: 0,
      maximum: 1,
      unit: "",
      open: "both",
    });
  }

  function planting(source: IAutoMovieEnvironmentPlanting): ITerrainPlanting {
    const path: string = `plantings.${source.id}`;
    const variation: number = source.variation ?? 1;
    const lean: number =
      source.lean !== undefined &&
      Number.isFinite(source.lean.most) &&
      source.lean.most >= 0 &&
      source.lean.most < 90
        ? source.lean.most
        : 0;
    const widestShare = (one: IAutoMovieEnvironmentSpecies): number => {
      if (one.trunks !== undefined) {
        if (
          one.width !== undefined ||
          !Number.isFinite(variation) ||
          variation < 0 ||
          variation > 1 ||
          !Number.isFinite(one.trunk) ||
          !(one.trunk > 0) ||
          !Number.isFinite(one.trunks.least) ||
          !Number.isFinite(one.trunks.most) ||
          !(one.trunks.least > 0) ||
          one.trunks.most < one.trunks.least
        )
          return 1;
        return 1 + variation * (one.trunks.most / one.trunk - 1);
      }
      return one.width !== undefined &&
        Number.isFinite(one.width.most) &&
        one.width.most > 0
        ? one.width.most
        : 1;
    };
    // Absent, the widest trunk at its scale, width and lean: no two trunks
    // overlap at that distance, as each radius is at most half of it. No source
    // gives a spacing.
    const spacing: number =
      source.spacing ??
      Math.max(
        0,
        ...source.species.map(
          (one): number =>
            (one.trunk * (one.scale ?? 1) * widestShare(one)) /
            Math.cos((lean * Math.PI) / 180),
        ),
      );
    const comparable: boolean = source.species.every(
      ({ trunk, scale = 1 }): boolean =>
        Number.isFinite(trunk) &&
        trunk >= 0 &&
        Number.isFinite(scale) &&
        scale > 0,
    );
    if (source.spacing !== undefined || (source.species.length !== 0 && comparable))
      number(`${path}.spacing`, spacing, SIZE);
    number(`${path}.variation`, variation, { minimum: 0, maximum: 1, unit: "" });
    if (source.count !== undefined)
      number(`${path}.count`, source.count, {
        minimum: 1,
        maximum: TERRAIN_PLANT_LIMIT,
        unit: "",
        whole: true,
      });
    if (source.species.length === 0)
      report({
        kind: "parameter",
        axis: `${path}.species`,
        value: source.species,
        reason: "nothing is named that would grow there",
        fix: "state at least one species",
      });
    const names: Set<string> = new Set();
    const species: readonly ITerrainSpecies[] = source.species.flatMap(
      (one: IAutoMovieEnvironmentSpecies): ITerrainSpecies[] => {
        const at: string = `${path}.species.${one.id}`;
        name(at, one.id, names);
        number(`${at}.weight`, one.weight ?? 1, { ...SIZE, unit: "" });
        number(`${at}.scale`, one.scale ?? 1, { ...SIZE, unit: "" });
        number(`${at}.trunk`, one.trunk, LENGTH);
        const ranged = (
          key: "height" | "width" | "heights" | "trunks",
          unit: string,
        ): boolean => {
          const range: IAutoMovieEnvironmentSpecies.IRange | undefined =
            one[key];
          return (
            range === undefined ||
            (number(`${at}.${key}.least`, range.least, { ...SHARE, unit }) &&
              number(`${at}.${key}.most`, range.most, {
                minimum: range.least,
                maximum: null,
                unit,
              }))
          );
        };
        ranged("height", "");
        ranged("width", "");
        const { stature } = one;
        if (stature !== undefined && number(`${at}.stature`, stature, SIZE))
          if (one.heights === undefined)
            report({
              kind: "parameter",
              axis: `${at}.stature`,
              value: stature,
              reason: 'only "heights" is read against it, and it states none',
              fix: 'state "heights" or leave "stature" out',
            });
        // A metre range is read over the model's own size, as a share.
        const share = (
          key: "heights" | "trunks",
          stated: "height" | "width",
          own: number | undefined,
          base: "stature" | "trunk",
        ): IAutoMovieEnvironmentSpecies.IRange | undefined => {
          const range: IAutoMovieEnvironmentSpecies.IRange | undefined =
            one[key];
          if (range === undefined) return one[stated];
          if (!ranged(key, "m")) return undefined;
          if (one[stated] !== undefined || own === undefined || !(own > 0)) {
            report({
              kind: "parameter",
              axis: `${at}.${key}`,
              value: range,
              reason:
                one[stated] !== undefined
                  ? `it states both "${stated}" and "${key}"`
                  : `"${key}" is read against "${base}", which is not above zero`,
              fix:
                one[stated] !== undefined
                  ? `keep one of "${stated}" and "${key}"`
                  : `state the model's own size as "${base}"`,
            });
            return undefined;
          }
          return {
            least: 1 + variation * (range.least / own - 1),
            most: 1 + variation * (range.most / own - 1),
          };
        };
        const height = share("heights", "height", stature, "stature");
        const width = share("trunks", "width", one.trunk, "trunk");
        if (one.tints !== undefined && one.tints.length === 0)
          report({
            kind: "parameter",
            axis: `${at}.tints`,
            value: one.tints,
            reason: "it states no tint to draw",
            fix: "state at least one tint or leave tints out",
          });
        one.tints?.forEach((tint: string, i: number): void => {
          if (!/^#[0-9a-fA-F]{6}$/.test(tint))
            report({
              kind: "parameter",
              axis: `${at}.tints.${i}`,
              value: tint,
              reason: `"${tint}" is no #RRGGBB colour`,
              fix: "state the tint as # and six hexadecimal digits",
            });
        });
        const model: IEnvironmentModel | null = context.model(
          one.model,
          `${at}.model`,
        );
        if (model === null) admitted = false;
        return model === null
          ? []
          : [{ source: one, model: model.model, height, width }];
      },
    );
    if (source.lean !== undefined) {
      const { toward, most, spread = 0 } = source.lean;
      number(`${path}.lean.toward`, toward, { ...PLACE, unit: "deg" });
      number(`${path}.lean.most`, most, {
        minimum: 0,
        maximum: 90,
        unit: "deg",
        open: "maximum",
      });
      number(`${path}.lean.spread`, spread, {
        minimum: 0,
        maximum: 180,
        unit: "deg",
      });
    }
    const areaType: unknown = source.area.type;
    if (
      areaType !== "disk" &&
      areaType !== "rectangle" &&
      areaType !== "polygon"
    ) {
      report({
        kind: "parameter",
        axis: `${path}.area.type`,
        value: areaType,
        reason: `"${String(areaType)}" is no planting area`,
        fix: 'state a "disk" or an outline',
      });
      return { source, species, spacing, area: null };
    }
    if (source.area.type !== "disk")
      return {
        source,
        species,
        spacing,
        area: area(`${path}.area`, source.area),
      };
    number(`${path}.area.center.x`, source.area.center.x, PLACE);
    number(`${path}.area.center.z`, source.area.center.z, PLACE);
    number(`${path}.area.radius`, source.area.radius, SIZE);
    return { source, species, spacing, area: null };
  }
}

type Range = Omit<IAutoMovieErrorRange, "kind">;

/** A size above zero. */
const SIZE: Range = { minimum: 0, maximum: null, unit: "m", open: "minimum" };

/** A size that may be zero. */
const LENGTH: Range = { minimum: 0, maximum: null, unit: "m" };

/** A climb for each metre, above zero. */
const RATE: Range = { minimum: 0, maximum: null, unit: "", open: "minimum" };

/** A share above zero. */
const SHARE: Range = { minimum: 0, maximum: null, unit: "", open: "minimum" };

/** Any finite number. */
const PLACE: Range = { minimum: null, maximum: null, unit: "m" };
