/**
 * Keep what some lists and sets hold, and answer how to bring it back.
 *
 * It can be brought back more than once.
 */
export function keepWork(
  lists: readonly unknown[][],
  sets: readonly Set<number>[],
): () => void {
  const [entries, numbers] = [
    lists.map((list) => [...list]),
    sets.map((set) => [...set]),
  ];
  return () => {
    lists.forEach((list, index) =>
      list.splice(0, list.length, ...entries[index]!),
    );
    sets.forEach((set, index) => {
      set.clear();
      numbers[index]!.forEach((number) => set.add(number));
    });
  };
}
