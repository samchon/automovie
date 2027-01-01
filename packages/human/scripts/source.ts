import { AutoMovieCliCommand } from "automovie";

void AutoMovieCliCommand.run(process.argv).then((code: number): void => {
  process.exitCode = code;
});
