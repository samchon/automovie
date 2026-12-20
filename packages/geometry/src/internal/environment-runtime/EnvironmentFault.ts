/** Report construction failures at the exact authored member that owns them. */
export class EnvironmentFault extends RangeError {
  public constructor(
    public readonly segments: readonly (string | number)[],
    message: string,
  ) {
    super(message);
  }
}
