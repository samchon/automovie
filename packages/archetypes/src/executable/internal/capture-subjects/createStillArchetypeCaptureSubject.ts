import type { AutoMovieCompilerModel } from "@automovie/compiler";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";
import { takeDrawn } from "./takeDrawn";

type Member = IAutoMovieModelDeclaration | {
  declaration: IAutoMovieModelDeclaration;
  state: IAutoMovieModelReader.IState | (
    (contacts: readonly IAutoMovieAffordance[]) => IAutoMovieModelReader.IState
  );
};

/** Compile only the selected still. Retain the neutral scene for collision binding. */
export function createStillArchetypeCaptureSubject(
  compiler: AutoMovieCompilerModel,
  members: Readonly<Record<string, Member>>,
  placements: Readonly<Partial<Record<string, IAutoMovieTransform>>> = {},
): IArchetypeCaptureSubject {
  const faults: string[] = [];
  return {
    faults,
    members: Object.entries(members).map(([name, input]): IArchetypeCaptureMember => {
      const declaration = "declaration" in input ? input.declaration : input;
      const publication = takeDrawn(name, compiler.compile(declaration), faults);
      const scene = takeDrawn(name, compiler.product(publication, { type: "scene" }), faults);
      const affordances = publication.model.affordances;
      const member = { name, scene, publication, placement: placements[name] };
      if (!("state" in input)) return { ...member, affordances };
      const state = typeof input.state === "function" ? input.state(affordances) : input.state;
      const reader = takeDrawn(name, compiler.prepare(publication, {
        tables: ["pose"], sites: affordances.map(({ id }) => id),
      }), faults);
      const pose = takeDrawn(name, reader.read({ type: "pose", state }), faults);
      return { ...member, pose, affordances: pose.affordances };
    }),
  };
}
