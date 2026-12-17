import type {
  IAutoMovieMotionError,
  IAutoMovieResult,
} from "@automovie/interface";

/** Read the prerequisites in order, preserving findings through the first refusal. */
export function compileMotionReadings<Input, Value>(
  read: (input: Input) => IAutoMovieResult<Value, IAutoMovieMotionError, null>,
): (
  inputs: readonly Input[],
) => IAutoMovieResult<readonly Value[], IAutoMovieMotionError, null> {
  return (
    inputs: readonly Input[],
  ): IAutoMovieResult<readonly Value[], IAutoMovieMotionError, null> => {
    const value: Value[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    for (const input of inputs) {
      const reading: ReturnType<typeof read> = read(input);
      if (reading.warnings !== undefined) warnings.push(...reading.warnings);
      if (!reading.success)
        return warnings.length === 0 ? reading : { ...reading, warnings };
      value.push(reading.value);
    }
    return {
      success: true,
      value,
      ...(warnings.length === 0 ? {} : { warnings }),
    };
  };
}
