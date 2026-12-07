/** A phase marker is exact or followed only by its published occurrence number. */
export function matches(name: string, marker: string): boolean {
  return (
    name === marker ||
    (name.startsWith(marker) && /^\d+$/.test(name.slice(marker.length)))
  );
}
