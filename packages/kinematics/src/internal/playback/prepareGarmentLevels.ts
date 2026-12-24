import { AutoMovieGeometryGarment as Cloth } from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieGarmentControl,
  IAutoMovieResult,
  IAutoMovieGarmentLevel as Level,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";
import type { AutoMoviePhysicsGarmentMotion as Garment } from "@automovie/physics";

import { motionFailure } from "../motion/motionFailure";
import { retainedPropsOf } from "../performance/retainedProps";
import type { IPlayedMaterial } from "./IPlayedMaterial";
import type { IReplayInput } from "./IReplayInput";
import { bindMaterial } from "./bindMaterial";
import type { integrateReplay } from "./integrateReplay";
import { layGarment } from "./layGarment";
import { playMaterials } from "./playMaterials";

/**
 * Offer everything that one performer wears at several mesh sizes.
 *
 * A level is one mesh size for the whole outfit, because each garment lies on the ones
 * under it as that level moves them. Its certificates compare it with the full solves
 * that the performance shows.
 */
export function prepareGarmentLevels(
  reader: Reader,
  { wearer, spacings }: Omit<Level.IProps, "performance">,
  services: {
    readonly solve: (
      input: IReplayInput,
    ) => IAutoMovieResult<ReturnType<typeof integrateReplay>, Finding, null>;
    /** Compare a coarser solve with the full one, or say why there is none. */
    readonly certify: (full: IReplayInput, coarse: IReplayInput) =>
      IAutoMovieResult<IAutoMovieGarmentControl.ICertificate | string, Finding, null>;
  },
): IAutoMovieResult<readonly Level[], Finding, null> {
  const props = retainedPropsOf(reader);
  const garments = [...props?.materials ?? []].flatMap((
    [prop, { input, below, cut }],
  ) =>
    input.worn?.wearer === wearer && cut ? [{ prop, input, worn: input.worn, below, cut }] : [])
    .sort((a, b) => a.below.length - b.below.length);
  if (!props || !garments.length) return motionFailure("motion.soft", "reference", wearer,
    "a performer who wears a garment of a dressing", "The performance has no worn garment for this performer.", ["wearer"]);
  const thinned = garments.find(({ worn }) => worn.control);
  if (thinned) return motionFailure("motion.soft", "reference", thinned.prop, "a performance without `control` on its garments",
    "A coarser mesh has no full solve to be certified against.", ["performance"]);

  /** Show the performance with the garments solved from other inputs. */
  function play(inputs: ReadonlyMap<string, IReplayInput>): Reader {
    const materials = new Map(props!.materials);
    const played: Map<string, IPlayedMaterial> = new Map();
    const laid: Map<string, Garment.ILayer> = new Map();
    for (const { prop, input: { domain: { id } }, cut } of garments) {
      const input: IReplayInput = inputs.get(id)!;
      const solved = services.solve(input);
      if (!solved.success) throw new Error(solved.errors[0]!.reason);
      if (!solved.value.success)
        throw new Error(solved.value.errors[0]!.reason);
      const below: Garment.ILayer[] = [];
      for (let one = input.under; one; one = one.under)
        below.push(laid.get(one.domain.id)!);
      laid.set(id, layGarment(input, solved.value.value)!);
      played.set(prop, bindMaterial(input, solved.value.value, wearer));
      materials.set(prop, { input, below, cut });
    }
    const opening = reader.read({ filmSecond: reader.interval.start });
    const performers = new Set(opening.value?.performers.map(({ id }) => id));
    return playMaterials(
      reader,
      props!.declarations,
      performers,
      played,
      materials,
    );
  }

  const levels: Level[] = [
    { id: "full", drift: 0, certificates: {}, performance: () => reader },
  ];
  for (const spacing of [...spacings].sort((a, b) => a - b)) {
    const path = ["spacings", spacings.indexOf(spacing)];
    const inputs: Map<string, IReplayInput> = new Map();
    const certificates: Record<string, IAutoMovieGarmentControl.ICertificate> = {};
    for (const { prop, input, worn, cut } of garments) {
      const refuse = (reason: string) => motionFailure(
        "motion.soft",
        "range",
        spacing,
        "a spacing above that of every worn garment that keeps its openings and holds",
        `${prop}: ${reason}`,
        path,
      );
      const control = Cloth.coarsen(cut, spacing);
      if (!control.success) return refuse(control.errors[0]!.reason);
      const coarse: IReplayInput = {
        ...input,
        worn: { ...worn, control: control.value },
        ...(input.under && { under: inputs.get(input.under.domain.id)! }),
      };
      inputs.set(input.domain.id, coarse);
      const certificate = services.certify(input, coarse);
      if (!certificate.success) return certificate;
      if (typeof certificate.value === "string")
        return refuse(certificate.value);
      certificates[prop] = certificate.value;
    }
    levels.push({
      id: String(spacing),
      certificates,
      performance: () => play(inputs),
      drift: Math.max(
        ...Object.values(certificates).map(({ drift }) => drift.maximum),
      ),
    });
  }
  return { success: true, value: levels };
}
