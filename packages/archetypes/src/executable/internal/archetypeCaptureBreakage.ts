import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieCompiledModel,
  IAutoMoviePartModel,
} from "@automovie/interface";

import { asPartCase } from "../cases/internal/asPartCase";
import { AutoMovieArchetypeWall } from "../../templates/architecture/AutoMovieArchetypeWall";
import { AutoMovieArchetypeDrinkware } from "../../templates/props/AutoMovieArchetypeDrinkware";
import { BREACHING } from "../cases/internal/BREACHING";
import { impactBottle } from "../cases/internal/impactBottle";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureFault } from "./capture-subjects/IArchetypeCaptureFault";
import type { IArchetypeCaptureMember } from "./capture-subjects/IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";
import { noteFaults } from "./capture-subjects/noteFaults";
import { takeDrawn } from "./capture-subjects/takeDrawn";

/**
 * Capture each intact model beside its remainder and released pieces, or alone with the findings
 * where it does not break.
 */
export function archetypeCaptureBreakage(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "fracture-beer-bottle": (compiler: AutoMovieCompilerModel) => captureBreakage(compiler,
      asPartCase("beer-bottle", AutoMovieArchetypeDrinkware.part(impactBottle(0))),
      { energy: 40, momentum: { x: 0.2, y: 0, z: 0 } },
    ),
    "fracture-wall-breach": (compiler: AutoMovieCompilerModel) => captureBreakage(compiler,
      asPartCase("wall-breach", AutoMovieArchetypeWall.part(BREACHING)),
      { energy: 2000, momentum: { x: 0, y: 0, z: -400 } },
    ),
  };
}

function captureBreakage(
  compiler: AutoMovieCompilerModel,
  declaration: IAutoMoviePartModel,
  hit: IAutoMovieCompiledModel.IHit,
): IArchetypeCaptureSubject {
  const faults: IArchetypeCaptureFault[] = [];
  const publication = takeDrawn("intact", compiler.compile(declaration), faults);
  const members: IArchetypeCaptureMember[] = [{
    name: "intact",
    scene: takeDrawn("intact", compiler.product(publication, { type: "scene" }), faults),
    publication,
    affordances: publication.model.affordances,
  }];
  // Where the break is not to be had, the reason stands beside the intact model.
  const reader = noteFaults("intact", compiler.prepare(publication, {
    tables: ["broken"], sites: [],
  }), faults);
  if (reader === null) return { members, faults };
  const broken = noteFaults("broken", reader.read({
    type: "broken", state: {}, hit, scenes: true,
  }), faults);
  if (broken === null) return { members, faults };
  const { scenes } = broken;
  if (scenes === undefined) {
    const finding = refuseHit(declaration, publication.model.contact?.fracture, hit.energy);
    faults.push({ label: "broken", finding });
    return { members, faults };
  }
  const { remainder, fragments } = scenes;
  if (remainder !== null)
    members.push({ name: "remainder", scene: remainder, affordances: remainder.affordances ?? [] });
  for (const { id, scene } of fragments)
    members.push({ name: `fragment-${id}`, scene, affordances: scene.affordances ?? [] });
  return { members, faults };
}

/**
 * Say why a hit leaves a model whole.
 *
 * @param threshold The energy that breaks the model, joules, or undefined where it states none.
 */
function refuseHit(
  declaration: IAutoMoviePartModel,
  threshold: number | undefined,
  energy: number,
): IAutoMovieArchetypeError {
  const common = {
    domain: "archetype",
    kind: "parameter",
    severity: "error",
    archetype: declaration.id,
    location: { subject: declaration.id },
  } as const;
  return threshold === undefined
    ? {
        ...common,
        axis: "fracture",
        path: "contact.fracture",
        value: null,
        expected: "the energy that breaks the model",
        reason: "The model states no energy that breaks it, so it stands whole.",
        fix: "State the fracture energy of the model.",
        feasible: null,
      }
    : {
        ...common,
        axis: "energy",
        path: "hit.energy",
        value: energy,
        expected: `at least ${threshold} J`,
        reason: `A hit of ${energy} J is below the ${threshold} J that break the model, so it stands whole.`,
        fix: "Hit the model harder or lower its fracture energy.",
        feasible: { kind: "range", minimum: threshold, maximum: null, unit: "J" },
      };
}
