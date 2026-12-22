import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { AutoMovieArchetypeDoor } from "../../../models/architecture/building/AutoMovieArchetypeDoor";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** The door's lock option: shut, open and with its deadbolt turned. */
const DEADBOLT = {
  rise: 0.08,
  cylinderDiameter: 0.022,
  cylinderProjection: 0.008,
  thumbturnLength: 0.045,
  turn: 90,
} as const;

/** Fixtures of a building and its street. */
export const buildingTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "door-hardware": (compiler: AutoMovieCompilerModel): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      shut: AutoMovieArchetypeDoor.create({ location: { file: "src/executable/internal/topics/buildingTopicCaptures.ts", line: 23, column: 13 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
      open: {
        declaration: AutoMovieArchetypeDoor.create({ location: { file: "src/executable/internal/topics/buildingTopicCaptures.ts", line: 25, column: 22 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
        state: { hinge: [70] },
      },
      turned: {
        declaration: AutoMovieArchetypeDoor.create({ location: { file: "src/executable/internal/topics/buildingTopicCaptures.ts", line: 29, column: 22 }, hardware: "lever", deadbolt: DEADBOLT }, 31),
        state: { deadboltThumbturn: [DEADBOLT.turn] },
      },
    }),
};
