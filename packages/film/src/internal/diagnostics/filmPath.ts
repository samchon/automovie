export function filmPath(segments: readonly (string | number)[]): string {
  let path: string = "$input";
  for (const segment of segments)
    path += typeof segment === "number" ? `[${segment}]` :
      /^[a-zA-Z_$][a-zA-Z_$0-9]*$/u.test(segment) ? "." + segment : `[${JSON.stringify(segment)}]`;
  return path;
}
