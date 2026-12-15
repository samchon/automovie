import { digestCaptureSource } from "../../capture/digestCaptureSource";

// Node reads NODE_PATH at startup, so the parent runs one process per search path.
void digestCaptureSource({
  root: process.argv[process.argv.length - 1]!,
  module: "subject.ts",
  props: null,
  backend: "probe",
}).then((digest: string | null): void => {
  process.stdout.write(JSON.stringify(digest));
});
