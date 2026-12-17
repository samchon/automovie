export function qualifyPlanPhysicalCoupledTargets(
  body: string,
  bone: string,
): string {
  return JSON.stringify([body, bone]);
}
