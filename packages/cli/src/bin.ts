#!/usr/bin/env node
import { AutoMovieCliCommand } from "./command/AutoMovieCliCommand";

void AutoMovieCliCommand.run(process.argv).then((code: number): void => {
  process.exitCode = code;
});
