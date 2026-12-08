/**
 * A horse's riding saddle as a prop a handler can carry, made of the saddle
 * parts of the same horse saddled.
 *
 * The prop keeps the saddled horse's model frame: every rigid part a saddled
 * horse has and the same horse untacked or bareback lacks (the saddle tree, its
 * leathers and stirrups) is laid again at its own place, so laying the prop's
 * `seat` on the horse's `saddle` socket (`AutoMovieArchetypeEquineCare`) puts
 * every part exactly where the producer saddles it. Flexible spans such as
 * reins stay with the horse. `grip` is the near (left) edge of the saddle tree,
 * where a hand carries and lays the saddle from the horse's near side.
 *
 * Package-private: workspace specs import it from its source path, and the
 * packed export map does not publish it.
 */
/**
 * The contacts: `grip`, the saddle tree's near edge a hand carries the saddle
 * by; `seat`, the saddle's frame, laid on the horse's `saddle` socket.
 */
export type EquineSaddlePropAffordance = "grip" | "seat";
