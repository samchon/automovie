# Check the declarations

## Expose the work

- Read the imports of the family and of its helpers. They may import only types, shared bases and the family's data.
- Apply the [bypass test](../construction/principle.md#recognize-a-bypass) to each function the family and its helpers hold.
- Request one result. Only that result and the results it depends on may be computed.
- Change one dimension and request the same results. Only results that read the dimension, directly or through another result, may be computed again.
- Change a value that an operation does not list as an input. Its result must stay the same.

## Find motion

- Apply the [motion test](../construction/principle.md#no-motion) to each parameter, field, table and returned value.
- Find each clip, track and sequence of poses the family publishes. None may remain.
- Read the model at the same joint values in forward, backward and shuffled order. Equal joint values must give equal models.
