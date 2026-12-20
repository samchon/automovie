import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompiledModel, IAutoMovieModelDeclaration } from "@automovie/interface";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeWall } from "../../models/architecture/building/AutoMovieArchetypeWall";
import { AutoMovieArchetypeDrinkware } from "../../models/props/container/AutoMovieArchetypeDrinkware";
import { BREACHING } from "../cases/internal/BREACHING";
import { impactBottle } from "../cases/internal/impactBottle";
import type { ArchetypeCaptureSubjectFactory } from "./capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureMember } from "./capture-subjects/IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./capture-subjects/IArchetypeCaptureSubject";

/** Capture each intact model beside its remainder and released pieces. */
export function archetypeCaptureBreakage(): Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> {
  return {
    "fracture-beer-bottle": () => captureBreakage(
      AutoMovieArchetypeDrinkware.create({
        location: { file: "src/executable/internal/archetypeCaptureBreakage.ts", line: 19, column: 7 },
        ...impactBottle(0),
      }),
      { energy: 40, momentum: { x: 0.2, y: 0, z: 0 } },
    ),
    "fracture-wall-breach": () => captureBreakage(
      AutoMovieArchetypeWall.create(BREACHING),
      { energy: 2000, momentum: { x: 0, y: 0, z: -400 } },
    ),
  };
}

function captureBreakage(
  declaration: IAutoMovieModelDeclaration,
  hit: IAutoMovieCompiledModel.IHit,
): IArchetypeCaptureSubject {
  const compiler = new AutoMovieCompiler();
  try {
    const publication = requireArchetypeFixture(compiler.model.compile(declaration));
    const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
      tables: ["broken"], sites: [],
    }));
    const { split, scenes } = requireArchetypeFixture(reader.read({
      type: "broken", state: {}, hit, scenes: true,
    }));
    if (!split || !scenes)
      throw new RangeError(`${declaration.id} has no split scene at ${hit.energy} J`);
    const members: IArchetypeCaptureMember[] = [{
      name: "intact",
      scene: requireArchetypeFixture(compiler.model.product(publication, { type: "scene" })),
      publication,
      affordances: publication.model.affordances,
    }];
    if (split.remainder && scenes.remainder)
      members.push({ name: "remainder", scene: scenes.remainder, affordances: split.remainder.affordances });
    for (const [index, { id, model }] of split.fragments.entries()) {
      const fragment = scenes.fragments[index];
      if (fragment?.id !== id) throw new RangeError(`Missing scene for fragment ${id}`);
      members.push({ name: `fragment-${id}`, scene: fragment.scene, affordances: model.affordances });
    }
    return { members };
  } finally {
    compiler.close();
  }
}
