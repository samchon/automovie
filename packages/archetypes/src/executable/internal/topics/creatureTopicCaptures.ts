import type { AutoMovieCompilerModel } from "@automovie/compiler";

import { crabCases } from "../../cases/crabCases";
import { frogCases } from "../../cases/frogCases";
import { jellyfishCases } from "../../cases/jellyfishCases";
import { myriapodCases } from "../../cases/myriapodCases";
import { nematodeCases } from "../../cases/nematodeCases";
import { spiderCases } from "../../cases/spiderCases";
import { squidCases } from "../../cases/squidCases";
import type { ArchetypeCaptureSubjectFactory } from "../capture-subjects/ArchetypeCaptureSubjectFactory";
import type { IArchetypeCaptureSubject } from "../capture-subjects/IArchetypeCaptureSubject";
import { createStillArchetypeCaptureSubject } from "../capture-subjects/createStillArchetypeCaptureSubject";

/** Small animals a motion walks, hops or swims. Each at rest and moved. */
export const creatureTopicCaptures: Readonly<
  Record<string, ArchetypeCaptureSubjectFactory>
> = {
  "crab": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: crabCases["crab-rest"]!.create(),
    }),
  "frog": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: frogCases["frog-rest"]!.create(),
    }),
  "jellyfish": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: jellyfishCases["jellyfish-rest"]!.create(),
    }),
  "myriapod": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: myriapodCases["myriapod-rest"]!.create(),
      tailBent: {
        declaration: myriapodCases["myriapod-tail-bent"]!.create(),
        state: { segment12: [45] },
      },
    }),
  "nematode": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: nematodeCases["nematode-rest"]!.create(),
      bent: {
        declaration: nematodeCases["nematode-bent"]!.create(),
        state: { segment6: [30] },
      },
    }),
  "spider": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: spiderCases["spider-rest"]!.create(),
    }),
  "squid": (
    compiler: AutoMovieCompilerModel,
  ): IArchetypeCaptureSubject =>
    createStillArchetypeCaptureSubject(compiler, {
      rest: squidCases["squid-rest"]!.create(),
    }),
};
