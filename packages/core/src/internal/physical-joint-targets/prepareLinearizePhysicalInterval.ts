export function prepareLinearizePhysicalInterval(
  minimum?: number,
  maximum?: number,
): (value: number) => (probe: number) => number[] {
  /*
   * Freeze only strictly violated inequality rows for finite-difference probes.
   * Exact one-sided boundaries remain free to depart into slack; equal finite
   * sides use one signed row selected to match the current nonlinear error.
   * Nonlinear merit remains clamped separately.
   */
  const equality: boolean = minimum !== undefined && minimum === maximum;
  return (value: number): ((probe: number) => number[]) => {
    const below: boolean =
      minimum !== undefined &&
      ((equality && value <= minimum) || value < minimum);
    const above: boolean = maximum !== undefined && value > maximum;
    return (probe: number): number[] => [
      ...(minimum !== undefined ? [below ? probe - minimum : 0] : []),
      ...(maximum !== undefined ? [above ? probe - maximum : 0] : []),
    ];
  };
}
