import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieAffordance,
  IAutoMovieModelDeclaration,
  IAutoMovieModelReader,
  IAutoMovieTransform,
} from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import type { IArchetypeCaptureMember } from "./IArchetypeCaptureMember";
import type { IArchetypeCaptureSubject } from "./IArchetypeCaptureSubject";

type Member = IAutoMovieModelDeclaration | {
  declaration: IAutoMovieModelDeclaration;
  state: IAutoMovieModelReader.IState | (
    (contacts: readonly IAutoMovieAffordance[]) => IAutoMovieModelReader.IState
  );
};

/** Compile only the selected still. Retain the neutral scene for collision binding. */
export function createStillArchetypeCaptureSubject(
  members: Readonly<Record<string, Member>>,
  placements: Readonly<Partial<Record<string, IAutoMovieTransform>>> = {},
): IArchetypeCaptureSubject {
  const compiler = new AutoMovieCompiler();
  try {
    return {
      members: Object.entries(members).map(([name, input]): IArchetypeCaptureMember => {
        const declaration = "declaration" in input ? input.declaration : input;
        const publication = requireArchetypeFixture(compiler.model.compile(declaration));
        const scene = requireArchetypeFixture(compiler.model.product(publication, { type: "scene" }));
        const affordances = publication.model.affordances;
        const member = { name, scene, publication, placement: placements[name] };
        if (!("state" in input)) return { ...member, affordances };
        const state = typeof input.state === "function" ? input.state(affordances) : input.state;
        const reader = requireArchetypeFixture(compiler.model.prepare(publication, {
          tables: ["pose"], sites: affordances.map(({ id }) => id),
        }));
        const pose = requireArchetypeFixture(reader.read({ type: "pose", state }));
        return { ...member, pose, affordances: pose.affordances };
      }),
    };
  } finally {
    compiler.close();
  }
}
