import type { IAutoMoviePerformanceReader as Reader } from "@automovie/interface";

import type { IPerformanceSnapshot } from "../performance/IPerformanceSnapshot";
import { preparePerformanceReader } from "../performance/preparePerformanceReader";
import {
  retainedPropsOf,
  type IRetainedProps,
} from "../performance/retainedProps";
import type { IPlayedMaterial } from "./IPlayedMaterial";

/**
 * Show solved materials in a performance.
 *
 * Every read of one of these props answers from its material, and one that the
 * performance already showed is replaced. Every other prop stays as it was.
 *
 * @param inputs What the materials were solved from, for movements that solve them again.
 */
export function playMaterials(
  base: Reader,
  props: IPerformanceSnapshot["props"],
  performers: ReadonlySet<string>,
  materials: ReadonlyMap<string, IPlayedMaterial>,
  inputs: IRetainedProps["materials"],
): Reader {
  const { start, end } = base.interval;
  /** The cloth of a prop at an instant of the interval. */
  function material(prop: string, { filmSecond, side }: Reader.IInstant) {
    return filmSecond >= start && filmSecond <= end && !(filmSecond === start && side === "left") &&
      !(filmSecond === end && side === "right") ? materials.get(prop) : undefined;
  }
  const retained = retainedPropsOf(base);
  const value = preparePerformanceReader(base, base.interval, (instant) => {
    const result = base.read(instant);
    if (!result.success) return result;
    const effects: Reader.IEffect[] = result.value.effects.filter((row) =>
      row.type !== "cloth" || !materials.has(row.subject));
    for (const { id: subject } of props) {
      const played = materials.get(subject);
      if (played)
        effects.push({ type: "cloth", subject, surface: played.surface(instant.filmSecond) });
    }
    return { success: true, value: { ...result.value, effects } };
  }, base, { declarations: props, sites: new Map(), ...retained, materials: inputs,
    // A motion names a place of a garment as it names a site of a prop.
    carrier: (id, name, instant, actor) =>
      (name === undefined ? undefined : material(id, instant)?.site(name, instant.filmSecond)) ??
        retained?.carrier?.(id, name, instant, actor) });
  value.prop = (id, instant, name) => {
    const frame = name === undefined ? undefined : material(id, instant)?.site(name, instant.filmSecond);
    if (frame === undefined) return base.prop(id, instant, name);
    return frame ? { success: true, value: frame } : { success: false, value: null, errors: [{
      domain: "motion", kind: "participant", severity: "error", performer: id, act: "prop", instance: 1,
      path: "", segments: ["site"], sources: [], iterations: [], axis: "site", value: name!, feasible: null,
      expected: "a place where the cloth is spread out", reason: "The cloth is folded to nothing at this site.",
      fix: "Select another instant or another site.",
    }] };
  };
  value.soft = (prop, instant) => {
    const played = material(prop, instant);
    return played ? { success: true, value: played.positions(instant.filmSecond) } : base.soft(prop, instant);
  };
  value.softRim = (prop, rim, instant) => {
    const points = material(prop, instant)?.rim(rim, instant.filmSecond);
    return points ? { success: true, value: points } : base.softRim(prop, rim, instant);
  };
  value.softLoad = (prop, performer, side, instant) => {
    const played = material(prop, instant);
    return played && performers.has(performer)
      ? { success: true, value: played.load(performer, side, instant.filmSecond) }
      : base.softLoad(prop, performer, side, instant);
  };
  value.garment = (selection) => {
    const cloth = materials.get(selection.subject);
    const support = cloth?.wearer;
    if (!cloth || !support) return base.garment(selection);
    return { success: true, value: { ...selection, start, end, sample(time) {
      return time >= start && time <= end ? { time, support, surface: cloth.surface(time) } : null;
    } } };
  };
  return value;
}
