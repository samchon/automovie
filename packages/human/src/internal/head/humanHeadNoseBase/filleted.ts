export function filleted(
  above: number,
  angle: number,
  radius: number,
): number {
  const reach: number = radius / Math.tan(Math.PI / 4 + angle / 2);
  if (above <= -reach) return 0;
  if (above >= reach * Math.sin(angle)) return above / Math.tan(angle);
  return radius - Math.sqrt(Math.max(0, radius ** 2 - (above + reach) ** 2));
}
