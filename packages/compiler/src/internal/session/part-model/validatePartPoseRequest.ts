import type { IAutoMovieGeometryPartCompiled } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMoviePartPoseRequest,
} from "@automovie/interface";

/**
 * Validate that every port and control named in a pose request exists on the
 * compiled part-model without compiling or allocating a pose reader.
 */
export function validatePartPoseRequest(
  compiled: Pick<IAutoMovieGeometryPartCompiled, "id" | "ports" | "controls">,
  request: IAutoMoviePartPoseRequest,
): readonly IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] {
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const seenPorts: Set<string> = new Set();
  for (let index: number = 0; index < request.ports.length; ++index) {
    const name: string = request.ports[index]!;
    if (seenPorts.has(name)) continue;
    seenPorts.add(name);
    if (!Object.hasOwn(compiled.ports, name)) {
      errors.push({
        domain: "compiler",
        producer: "model.prepare",
        kind: "reference",
        severity: "error",
        path: "",
        segments: ["ports", index],
        sources: [],
        iterations: [],
        value: name,
        expected: `A public port of "${compiled.id}"`,
        reason: `Unknown public port "${name}" on model "${compiled.id}".`,
        fix: `Select one of the public ports exported by "${compiled.id}".`,
      });
    }
  }
  const seenControls: Set<string> = new Set();
  for (let index: number = 0; index < request.controls.length; ++index) {
    const name: string = request.controls[index]!;
    if (seenControls.has(name)) continue;
    seenControls.add(name);
    if (!Object.hasOwn(compiled.controls, name)) {
      errors.push({
        domain: "compiler",
        producer: "model.prepare",
        kind: "reference",
        severity: "error",
        path: "",
        segments: ["controls", index],
        sources: [],
        iterations: [],
        value: name,
        expected: `A public control of "${compiled.id}"`,
        reason: `Unknown public control "${name}" on model "${compiled.id}".`,
        fix: `Select one of the public controls exported by "${compiled.id}".`,
      });
    }
  }
  return errors;
}
