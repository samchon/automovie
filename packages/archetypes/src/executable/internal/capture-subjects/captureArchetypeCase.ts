import type { AutoMovieCompilerModel } from "@automovie/compiler";

import type { IArchetypeCase } from "../../cases/IArchetypeCase";
import { readCaseState } from "../../cases/internal/readCaseState";
import type { ArchetypeCaptureSubjectFactory } from "./ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";
import { takeDrawn } from "./takeDrawn";

/**
 * Draw one case alone, under its own name and with its joints where the case
 * poses them. The neutral scene stays beside the pose for collision binding.
 */
export function captureArchetypeCase(
  name: string,
  one: Pick<IArchetypeCase, "create" | "state">,
): ArchetypeCaptureSubjectFactory {
  return (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const faults: string[] = [];
    const publication = takeDrawn(name, compiler.compile(one.create()), faults);
    const { affordances } = publication.model;
    const member = {
      name,
      scene: takeDrawn(name, compiler.product(publication, { type: "scene" }), faults),
      publication,
    };
    if (one.state === undefined)
      return { members: [{ ...member, affordances }], faults };
    const reader = takeDrawn(name, compiler.prepare(publication, {
      tables: ["pose"], sites: affordances.map(({ id }) => id),
    }), faults);
    const pose = takeDrawn(name, reader.read({
      type: "pose", state: readCaseState(one, publication.model),
    }), faults);
    return { members: [{ ...member, pose, affordances: pose.affordances }], faults };
  };
}
