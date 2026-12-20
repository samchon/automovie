export function push(
  map: Map<string, string[]>,
  key: string,
  value: string,
): void {
  const bucket: string[] | undefined = map.get(key);
  if (bucket === undefined) map.set(key, [value]);
  else bucket.push(value);
}
