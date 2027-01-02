import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IArchetypeCase } from "../../cases/IArchetypeCase";
import { asPartCase } from "../../cases/internal/asPartCase";
import { readCaseState } from "../../cases/internal/readCaseState";
import type { ArchetypeCaptureSubjectFactory } from "./ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureFault } from "./IArchetypeCaptureFault";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";
import { noteFaults } from "./noteFaults";
import { takeDrawn } from "./takeDrawn";

/**
 * Draw one case alone, under its own name and with its joints where the case
 * poses them. The neutral scene stays beside the pose for collision binding,
 * and stands alone with the findings where the pose is not to be had.
 */
export function captureArchetypeCase(
  name: string,
  one: Pick<IArchetypeCase, "state"> & {
    create: () => ReturnType<IArchetypeCase["create"]> | IAutoMoviePartUse;
  },
): ArchetypeCaptureSubjectFactory {
  return (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject => {
    const faults: IArchetypeCaptureFault[] = [];
    const built = one.create();
    const declaration =
      typeof built === "object" &&
      built !== null &&
      "part" in built
        ? AutoMovieArchetypePart.model(name, built)
        : typeof built === "object" &&
            built !== null &&
            "type" in built &&
            (built.type === "leaf" ||
              built.type === "frame" ||
              built.type === "import" ||
              built.type === "assembly")
          ? asPartCase(name, built)
          : built;
    const publication = takeDrawn(name, compiler.compile(declaration), faults);
    const member = {
      name,
      scene: takeDrawn(name, compiler.product(publication, { type: "scene" }), faults),
      publication,
    };
    const rest: IArchetypeCaptureSubject = {
      members: [{ ...member, affordances: member.scene.affordances ?? publication.model.affordances }],
      faults,
    };
    if (one.state === undefined) return rest;
    const reader = noteFaults(name, compiler.prepare(publication, {
      tables: ["pose"], sites: publication.model.affordances.map(({ id }) => id),
      poseAffordances: "scene",
    }), faults);
    if (reader === null) return rest;
    const pose = noteFaults(name, reader.read({
      type: "pose", state: readCaseState(one, reader),
    }), faults);
    if (pose === null) return rest;
    return { members: [{ ...member, pose, affordances: pose.affordances }], faults };
  };
}
